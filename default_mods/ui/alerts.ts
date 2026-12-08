import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** The failure alert's layout: a long address breaks anywhere, and the message follows it without a gap. */
export const ALERT_STYLE: PartStyle = {
  part: "alert",
  css: `
    [role="alert"] > code { overflow-wrap: anywhere; }
    [role="alert"] > p { margin: 0; }
  `,
};

/** An error: `role="alert"` gives it the app's destructive alert look. */
export function buildErrorAlert(text: string): HTMLElement {
  const alert = document.createElement("p");
  alert.setAttribute("role", "alert");
  alert.textContent = text;
  return alert;
}

/** A notice: `role="status"` gives it the app's default alert look. */
export function buildStatusMessage(text: string): HTMLElement {
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.textContent = text;
  return status;
}

/**
 * The region for the errors of opening another view. The base stylesheet
 * draws a non-empty `role="status"` as an alert box, so it stays empty, and
 * draws nothing, until an error.
 */
export function buildMessageRegion(): HTMLElement {
  const region = document.createElement("p");
  region.setAttribute("role", "status");
  return region;
}

/** A file that cannot be read: its address and the error message, as an alert. */
export function buildFailureAlert(address: string, error: string): HTMLElement {
  addPartStyle(ALERT_STYLE);
  const alert = document.createElement("div");
  alert.setAttribute("role", "alert");
  const addressCode = document.createElement("code");
  addressCode.textContent = address;
  const message = document.createElement("p");
  message.textContent = error;
  alert.append(addressCode, message);
  return alert;
}
