// Servo test on GPIO5 using the ESP32 LEDC hardware directly (no servo library).
// Watch the serial monitor at 115200.
//
// Phase 1 sends a 1500 us "neutral" pulse for 5 seconds.
//   - A continuous rotation servo STOPS here. If yours stops, it is a 360 degree continuous servo.
//   - A normal 180 degree servo just sits at the middle (about 90 degrees).
// Phase 2 sweeps 0, 45, 88, 45, 0 degrees. A positional servo follows it. A continuous servo
// only spins faster or slower and changes direction.
#include <Arduino.h>

constexpr uint8_t SERV_PIN = 5;
constexpr uint32_t FREQ_HZ = 50;
constexpr uint8_t RES_BITS = 14;

uint32_t dutyForUs(uint32_t us) {
  return (uint32_t)((uint64_t)us * ((1UL << RES_BITS) - 1) / (1000000UL / FREQ_HZ));
}

void setPulseUs(uint32_t us) {
#if ESP_ARDUINO_VERSION_MAJOR >= 3
  ledcWrite(SERV_PIN, dutyForUs(us));
#else
  ledcWrite(0, dutyForUs(us));
#endif
  Serial.print("Pulse ");
  Serial.print(us);
  Serial.println(" us");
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
  Serial.println("Phase 1: neutral for 5 s (a continuous servo should stop)");
  setPulseUs(1500);
  delay(5000);

  Serial.println("Phase 2: sweep 0, 45, 88, 45, 0 degrees");
  const int angles[] = {0, 45, 88, 45, 0};
  for (int a : angles) {
    Serial.print("Angle ");
    Serial.println(a);
    setPulseUs(500 + (uint32_t)a * (2400 - 500) / 180);
    delay(1500);
  }
}
