import { parseSetCookie } from "cookie";

/** Assert on the wire representation, including all independently serialized cookies. */
export function responseCookie(response: Response, name: string) {
  return response.headers
    .getSetCookie()
    .map((value) => parseSetCookie(value))
    .find((cookie) => cookie.name === name);
}
