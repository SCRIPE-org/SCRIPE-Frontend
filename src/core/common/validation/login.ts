import { required } from "./engine";
import { emailOrUsername } from "./identity";

export const LOGIN_FORM = {
  identifier: [required(), emailOrUsername()],
  password: [required()],
};
