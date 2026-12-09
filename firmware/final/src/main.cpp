#include <Arduino.h>
#include <Adafruit_NeoPixel.h>
#include <ESP32Servo.h>
#include <esp_system.h>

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

// ----- Pins -----
constexpr uint8_t TRIG_PIN = 3;
constexpr uint8_t ECHO_PIN = 1;
constexpr uint8_t REDD_PIN = 6;
constexpr uint8_t GREE_PIN = 8;
constexpr uint8_t SERV_PIN = 5;

// ----- Sensing -----
constexpr uint8_t THRESHOLD_CM = 20;             // Open the lid when something is this close or closer
constexpr uint8_t MIN_CM = 1;                    // Ignore a reading of 0, which means no echo
constexpr unsigned long ECHO_TIMEOUT_US = 25000; // Give up on one reading after 25 ms
constexpr unsigned long SAMPLE_MS = 60;          // Time between readings (the HC-SR04 needs at least 50)
constexpr uint8_t VOTE_WINDOW = 5;               // Look at the last 5 readings
constexpr uint8_t VOTES_TO_OPEN = 3;             // 3 of the last 5 must be near to open
constexpr unsigned long CLOSE_DELAY_MS = 1500;   // Stay open this long after the last near reading
constexpr unsigned long REARM_MS = 800;          // After closing, wait this long with nothing near before opening again
constexpr uint16_t SENSOR_FAULT_SAMPLES = 60;    // This many empty readings in a row means a sensor fault

// ----- Servo -----
#if SERVO_MODE == SERVO_POSITIONAL
constexpr uint8_t CLOSED_ANGLE = 0;       // Servo angle with the lid shut
constexpr uint8_t OPEN_ANGLE = 88;        // Servo angle with the lid open (hard stop is at 88 degrees)
constexpr unsigned long MOVE_MS = 600;    // Time allowed for the lid to finish moving
#else
// A continuous servo has no position control. 1500 us is stop, a longer pulse turns one way
// and a shorter pulse turns the other. The lid is moved by running the servo for a set time,
// so these numbers MUST be calibrated on the real build. Swap OPEN_US and CLOSE_US if the lid
// moves the wrong way. Closing runs a little longer than opening so any drift is cleared at the
// closed end, which is the reference position.
constexpr int STOP_US = 1500;             // Neutral pulse. If it creeps, trim the pot on the servo (see servo_test).
constexpr bool DETACH_WHEN_IDLE = false;  // false: keep sending the neutral pulse so noise cannot spin it
constexpr int OPEN_US = 1400;             // Slow turn to open (direction reversed from 1600)
constexpr int CLOSE_US = 1600;            // Slow turn to close
unsigned long openMs = 400;               // Run time to open the lid about 88 degrees. Tune live, see below.
constexpr unsigned long CLOSE_EXTRA_MS = 150; // Closing runs this much longer than opening

// Tuning from the serial monitor (115200), no reflashing needed:
//   o = open now, c = close now, + = open 25 ms longer, - = open 25 ms shorter, p = print timings
// Start with the lid closed. Press o, and if it turns past 88 degrees press - a few times, close
// with c, and repeat until it stops at 88. Then copy the final number into openMs above.
#endif

Adafruit_NeoPixel strip(1, 10, NEO_GRB + NEO_KHZ800); // 1 LED on GPIO10
Servo servo;

enum LidState { LID_CLOSED, LID_OPENING, LID_OPEN, LID_CLOSING };
LidState lid = LID_CLOSED;
unsigned long moveEndMs = 0;

// ---------------------------------------------------------------------------
// Servo helpers. Moves never block: the state machine in loop() checks the clock.
// ---------------------------------------------------------------------------
void servoSetup() {
  servo.setPeriodHertz(50);
#if SERVO_MODE == SERVO_POSITIONAL
  servo.attach(SERV_PIN, 500, 2400);
  servo.write(CLOSED_ANGLE);
#else
  servo.attach(SERV_PIN, 500, 2500);
  servo.writeMicroseconds(STOP_US);
  delay(200);
  if (DETACH_WHEN_IDLE) servo.detach();
#endif
}

void startMove(bool open) {
  unsigned long now = millis();
#if SERVO_MODE == SERVO_POSITIONAL
  servo.write(open ? OPEN_ANGLE : CLOSED_ANGLE);
  moveEndMs = now + MOVE_MS;
#else
  if (!servo.attached()) servo.attach(SERV_PIN, 500, 2500);
  servo.writeMicroseconds(open ? OPEN_US : CLOSE_US);
  moveEndMs = now + (open ? openMs : openMs + CLOSE_EXTRA_MS);
#endif
  lid = open ? LID_OPENING : LID_CLOSING;
  Serial.println(open ? "Lid opening" : "Lid closing");
}

void finishMove() {
#if SERVO_MODE == SERVO_CONTINUOUS
  servo.writeMicroseconds(STOP_US);
  if (DETACH_WHEN_IDLE) {
    delay(30);
    servo.detach();
  }
#endif
  lid = (lid == LID_OPENING) ? LID_OPEN : LID_CLOSED;
  Serial.println(lid == LID_OPEN ? "Lid open" : "Lid closed");
}

// ---------------------------------------------------------------------------
// Sensor: one reading in cm, or 0 if no echo came back.
// ---------------------------------------------------------------------------
int readDistanceCm() {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10); // The HC-SR04 needs a 10 microsecond pulse
  digitalWrite(TRIG_PIN, LOW);
  unsigned long echo = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  return echo / 58; // Converts the echo time to centimetres
}

#if SERVO_MODE == SERVO_CONTINUOUS
// Serial commands for tuning the continuous servo timing.
void handleSerialCommands() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    bool moving = (lid == LID_OPENING || lid == LID_CLOSING);
    if (c == 'o' && !moving) {
      startMove(true);
    } else if (c == 'c' && !moving) {
      startMove(false);
    } else if (c == '+') {
      openMs += 25;
    } else if (c == '-') {
      if (openMs > 25) openMs -= 25;
    } else if (c != 'p') {
      continue;
    }
    Serial.print("openMs=");
    Serial.print(openMs);
    Serial.print(" closeMs=");
    Serial.println(openMs + CLOSE_EXTRA_MS);
  }
}
#endif

void showLeds(bool sensorFault) {
  bool open = (lid == LID_OPEN || lid == LID_OPENING);
  digitalWrite(GREE_PIN, (!sensorFault && open) ? HIGH : LOW);
  digitalWrite(REDD_PIN, (!sensorFault && !open) ? HIGH : LOW);
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("Hello, Auto Dust Bin v3!");
#if SERVO_MODE == SERVO_POSITIONAL
  Serial.println("Servo mode: positional (SG90)");
#else
  Serial.println("Servo mode: continuous rotation (MG90S). Start with the lid closed.");
#endif
  // 1 = power on, 3 = software reset, 4 = panic, 15 = brown-out (the supply sagged)
  Serial.print("Reset reason: ");
  Serial.println((int)esp_reset_reason());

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

  showLeds(false);
}

void loop() {
  static uint8_t votes = 0;            // Bit history of the last readings: 1 = something near
  static uint16_t emptyRun = 0;        // Readings in a row with no echo
  static unsigned long lastSampleMs = 0;
  static unsigned long lastNearMs = 0;
  static unsigned long lastPrintMs = 0;
  static bool armed = true;            // False after closing until the sensor has seen nothing near for a moment
  static int lastDistance = 0;
  unsigned long now = millis();
#if SERVO_MODE == SERVO_CONTINUOUS
  handleSerialCommands();
#endif

  // Finish a move when its time is up.
  if ((lid == LID_OPENING || lid == LID_CLOSING) && (long)(now - moveEndMs) >= 0) {
    finishMove();
    votes = 0;            // Forget readings taken while the motor was running
    lastNearMs = now;     // Always stay open for at least CLOSE_DELAY_MS after opening
    if (lid == LID_CLOSED) armed = false; // Must see nothing near before it can open again
    lastSampleMs = now;
  }

  // Take a reading at a steady rate. Readings are ignored while the lid is moving because
  // the motor makes electrical noise and drags the supply down.
  bool moving = (lid == LID_OPENING || lid == LID_CLOSING);
  if (!moving && (now - lastSampleMs) >= SAMPLE_MS) {
    lastSampleMs = now;
    int d = readDistanceCm();
    lastDistance = d;
    bool near = (d >= MIN_CM && d <= THRESHOLD_CM);
    emptyRun = (d == 0) ? (emptyRun < 65535 ? emptyRun + 1 : emptyRun) : 0;
    votes = ((votes << 1) | (near ? 1 : 0)) & ((1 << VOTE_WINDOW) - 1);
    if (near) lastNearMs = now;
  }

  // Decide what the lid should do.
  uint8_t nearVotes = __builtin_popcount(votes);
  if (!armed && !moving && nearVotes == 0 && (now - lastNearMs) >= REARM_MS) armed = true;
  if (lid == LID_CLOSED && armed && nearVotes >= VOTES_TO_OPEN) {
    startMove(true);
  } else if (lid == LID_OPEN && nearVotes == 0 && (now - lastNearMs) >= CLOSE_DELAY_MS) {
    startMove(false);
  }

  bool sensorFault = (emptyRun >= SENSOR_FAULT_SAMPLES);
  showLeds(sensorFault);

  if ((now - lastPrintMs) >= 1000) {
    lastPrintMs = now;
    Serial.print("t=");
    Serial.print(now / 1000);
    Serial.print("s Distance: ");
    Serial.print(lastDistance);
    Serial.print(" cm, near readings: ");
    Serial.print(nearVotes);
    Serial.print("/");
    Serial.print(VOTE_WINDOW);
    Serial.print(armed ? " armed" : " waiting");
    Serial.println(sensorFault ? ", SENSOR FAULT" : "");
  }
}
