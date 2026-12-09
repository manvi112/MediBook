// express-session's regenerate() is callback based; this wraps it in a promise
// so the auth controller can await it.
//
// Why it matters: signing in on an existing session id lets an attacker who
// planted that id in the victim's browser beforehand keep using it afterwards
// (session fixation). Issuing a brand new id at sign-in closes that.
export const regenerateSession = (req) =>
  new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
