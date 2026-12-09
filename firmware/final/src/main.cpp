#include <Arduino.h>
#include <Adafruit_NeoPixel.h>
#include <ESP32Servo.h>

// ---------------------------------------------------------------------------
// Servo type, chosen at build time with the PlatformIO environment:
//   sg90               (default) positional 180 degree servo, the original design
//   mg90s_continuous   360 degree continuous rotation servo, driven by timed moves
// ---------------------------------------------------------------------------
#define SERVO_POSITIONAL 0
#define SERVO_CONTINUOUS 1
#ifndef SERVO_MODE
#define SERVO_MODE SERVO_POSITIONAL
#endif

constexpr uint8_t TRIG_PIN = 3;
constexpr uint8_t ECHO_PIN = 1;
constexpr uint8_t REDD_PIN = 6;
constexpr uint8_t GREE_PIN = 8;
constexpr uint8_t SERV_PIN = 5;

constexpr uint8_t THRESHOLD_CM = 20; // This is the distance from sensor in cm to open lid
constexpr unsigned long ECHO_TIMEOUT_US = 30000; // Give up after 30 ms (about 5 m)

Adafruit_NeoPixel strip(1, 10, NEO_GRB + NEO_KHZ800); // 1 LED on GPIO10

Servo servo;

#if SERVO_MODE == SERVO_POSITIONAL
// ----- Positional servo (SG90 or a standard 180 degree MG90S) -----
constexpr uint8_t CLOSED_ANGLE = 0;  // Servo angle with the lid shut
constexpr uint8_t OPEN_ANGLE = 88;   // Servo angle with the lid open (hard stop is at 88 degrees)

void servoSetup() {
  servo.setPeriodHertz(50);          // Standard 50 Hz servo signal
  servo.attach(SERV_PIN, 500, 2400); // Pulse width range in microseconds
  servo.write(CLOSED_ANGLE);
}

void openLid() { servo.write(OPEN_ANGLE); }
void closeLid() { servo.write(CLOSED_ANGLE); }

#else
// ----- Continuous rotation servo (360 degree MG90S) -----
// A continuous servo has no position control. 1500 us is stop, a longer pulse turns one way
// and a shorter pulse turns the other. The lid is opened and closed by running the servo
// for a set time, so these numbers MUST be calibrated on the real build.
// Swap OPEN_DIR and CLOSE_DIR if the lid moves the wrong way.
constexpr int STOP_US = 1500;        // Neutral pulse. If it creeps, trim with the pot on the servo.
constexpr int OPEN_US = 1600;        // Slow turn one way (1500 to 1700 is gentle, 1500 +/- 500 is full speed)
constexpr int CLOSE_US = 1400;       // Slow turn the other way
constexpr unsigned long OPEN_MS = 600;  // How long to run to open the lid about 88 degrees
constexpr unsigned long CLOSE_MS = 600; // How long to run to close it again

bool lidIsOpen = false; // Tracked in software, there is no position feedback

void runServo(int pulseUs, unsigned long ms) {
  servo.attach(SERV_PIN, 500, 2500);
  servo.writeMicroseconds(pulseUs);
  delay(ms);
  servo.writeMicroseconds(STOP_US);
  delay(50);
  servo.detach(); // Stop sending pulses so the servo does not creep
}

void servoSetup() {
  servo.setPeriodHertz(50);
  servo.attach(SERV_PIN, 500, 2500);
  servo.writeMicroseconds(STOP_US);
  delay(200);
  servo.detach();
}

void openLid() {
  if (!lidIsOpen) {
    runServo(OPEN_US, OPEN_MS);
    lidIsOpen = true;
  }
}

void closeLid() {
  if (lidIsOpen) {
    runServo(CLOSE_US, CLOSE_MS);
    lidIsOpen = false;
  }
}
#endif

// Returns the distance in cm, or 0 if no echo came back (sensor missing or too far).
int readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10); // The HC-SR04 needs a 10 microsecond pulse
  digitalWrite(TRIG_PIN, LOW);

  unsigned long echo = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  return echo / 58; // Converts the echo time to centimetres
}

void setup() {
  Serial.begin(115200);
  Serial.println("Hello, Auto Dust Bin v3!");
#if SERVO_MODE == SERVO_POSITIONAL
  Serial.println("Servo mode: positional (SG90)");
#else
  Serial.println("Servo mode: continuous rotation (MG90S)");
#endif

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(REDD_PIN, OUTPUT);
  pinMode(GREE_PIN, OUTPUT);

  // The standard Arduino Servo library does not support the ESP32, so this uses ESP32Servo.
  ESP32PWM::allocateTimer(0);
  servoSetup();

  strip.begin();
  strip.setBrightness(30);
  strip.show();
  strip.setPixelColor(0, strip.Color(0, 255, 0)); // GREEN: powered and running
  strip.show();
}

void loop() {
  int distance = readDistanceCm();
  Serial.print("Distance: ");
  Serial.print(distance);
  Serial.println(" cm");

  if (distance == 0) { // This means the sensor is not working or connected.
    closeLid();
    digitalWrite(REDD_PIN, LOW);
    digitalWrite(GREE_PIN, LOW);
    Serial.println("ERROR");
  } else if (distance > THRESHOLD_CM) { // Close the bin
    closeLid();
    digitalWrite(REDD_PIN, HIGH);
    digitalWrite(GREE_PIN, LOW);
    Serial.println("Bin closed");
  } else { // Within the threshold: open the bin
    openLid();
    digitalWrite(REDD_PIN, LOW);
    digitalWrite(GREE_PIN, HIGH);
    Serial.println("Bin open");
  }

  delay(1000); // Wait 1s
}
