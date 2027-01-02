import { ERROR_CODES, finding, throwIfErrors } from "../core/errors.js";
import type { MeasurementModel } from "../core/types.js";

/** These emitters describe factor loadings, not a specified formative model. */
export function requireReflectiveMeasurement(measurement: MeasurementModel, format: "lavaan" | "AMOS"): void {
  throwIfErrors(measurement.constructs
    .filter((construct) => construct.kind === "formative")
    .map((construct) => finding(
      ERROR_CODES.unsupported_formative_emission,
      `constructs.${construct.code}`,
      `${format} emitter does not specify a formative construct ${construct.code}. Use the SmartPLS indicator map or a researcher-reviewed formative specification; do not change construct kind merely to emit syntax.`,
    )));
}
