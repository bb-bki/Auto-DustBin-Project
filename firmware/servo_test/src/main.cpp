// Servo test: sweeps the SG90 on GPIO5 between 0 and 88 degrees using the ESP32 LEDC
// hardware directly (no servo library). Watch the serial monitor at 115200.
// If the servo moves here, wiring and power are fine and the problem is in the main firmware.
// If it does not move here, check 5V, ground and the signal wire on GPIO5.
#include <Arduino.h>

constexpr uint8_t SERV_PIN = 5;
constexpr uint32_t FREQ_HZ = 50;
constexpr uint8_t RES_BITS = 14;

uint32_t dutyForAngle(int angle) {
  uint32_t us = 500 + (uint32_t)angle * (2400 - 500) / 180; // 500 to 2400 microsecond pulse
  return (uint32_t)((uint64_t)us * ((1UL << RES_BITS) - 1) / (1000000UL / FREQ_HZ));
}

void setServo(int angle) {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcWrite(SERV_PIN, dutyForAngle(angle));
#else
  ledcWrite(0, dutyForAngle(angle));
#endif
  Serial.print("Servo to ");
  Serial.print(angle);
  Serial.println(" degrees");
}

void setup() {
  Serial.begin(115200);
  delay(1500);
  Serial.println("Servo test starting");
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  bool ok = ledcAttach(SERV_PIN, FREQ_HZ, RES_BITS);
  Serial.println(ok ? "LEDC attach ok" : "LEDC attach FAILED");
#else
  ledcSetup(0, FREQ_HZ, RES_BITS);
  ledcAttachPin(SERV_PIN, 0);
  Serial.println("LEDC set up on channel 0");
#endif
}

void loop() {
  const int angles[] = {0, 45, 88, 45, 0};
  for (int a : angles) {
    setServo(a);
    delay(1500);
  }
}
