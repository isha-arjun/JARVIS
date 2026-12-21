import { describe, expect, it } from "vitest";
import { describeWeatherCode, formatTemperature } from "./weather";

describe("weather helpers", () => {
  it("maps common Open-Meteo weather codes to readable conditions", () => {
    expect(describeWeatherCode(0)).toBe("Clear sky");
    expect(describeWeatherCode(61)).toBe("Slight rain");
    expect(describeWeatherCode(95)).toBe("Thunderstorm");
  });

  it("uses Celsius by default and supports Fahrenheit", () => {
    expect(formatTemperature(25)).toBe("25°");
    expect(formatTemperature(0, "fahrenheit")).toBe("32°");
  });

  it("handles unknown weather codes safely", () => {
    expect(describeWeatherCode(999)).toBe("Unknown conditions");
  });
});
