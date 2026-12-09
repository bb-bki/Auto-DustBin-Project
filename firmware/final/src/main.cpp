#include <Arduino.h>
#include <Adafruit_NeoPixel.h>
#include <ESP32Servo.h>

constexpr uint8_t TRIG_PIN = 3;
constexpr uint8_t ECHO_PIN = 1;
constexpr uint8_t REDD_PIN = 6;
constexpr uint8_t GREE_PIN = 8;
constexpr uint8_t SERV_PIN = 5;

constexpr uint8_t THRESHOLD_CM = 20; // This is the distance from sensor in cm to open lid
constexpr uint8_t CLOSED_ANGLE = 0;  // Servo angle with the lid shut
constexpr uint8_t OPEN_ANGLE = 88;   // Servo angle with the lid open (hard stop is at 88 degrees)
constexpr unsigned long ECHO_TIMEOUT_US = 30000; // Give up after 30 ms (about 5 m)

Adafruit_NeoPixel strip(1, 10, NEO_GRB + NEO_KHZ800); // 1 LED on GPIO10

Servo servo;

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

  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(REDD_PIN, OUTPUT);
  pinMode(GREE_PIN, OUTPUT);

  // The standard Arduino Servo library does not support the ESP32, so this uses ESP32Servo.
  ESP32PWM::allocateTimer(0);
  servo.setPeriodHertz(50);        // Standard 50 Hz servo signal
  servo.attach(SERV_PIN, 500, 2400); // Pulse width range in microseconds for an SG90
  servo.write(CLOSED_ANGLE);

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
    servo.write(CLOSED_ANGLE);
    digitalWrite(REDD_PIN, LOW);
    digitalWrite(GREE_PIN, LOW);
    Serial.println("ERROR");
  } else if (distance > THRESHOLD_CM) { // Close the bin
    servo.write(CLOSED_ANGLE);
    digitalWrite(REDD_PIN, HIGH);
    digitalWrite(GREE_PIN, LOW);
    Serial.println("Bin closed");
  } else { // Within the threshold: open the bin
    servo.write(OPEN_ANGLE);
    digitalWrite(REDD_PIN, LOW);
    digitalWrite(GREE_PIN, HIGH);
    Serial.println("Bin open");
  }

  delay(1000); // Wait 1s
}
