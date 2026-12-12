// Push till iPhone via Apple (APNs), kopierad från Moon Dust / Earn Your Time (D:\GamesProjects\SERVER-OCH-NOTISER.md).
// Nyckeln APNS_KEY (innehållet i Apples .p8) är en hemlighet i Cloudflare och skrivs aldrig ut. Vanliga variabler i
// wrangler.toml: TEAM_ID, APNS_KEY_ID, TOPIC (appens bundle-id). APNS_HOST bara i testerna (annars Apples riktiga
// adress för produktion, som TestFlight- och App Store-byggen använder).
//   skickaPush(env, token, { title, body, data, grupp, giltig }) → { status, reason, glom }
//     glom = sant när Apple säger att telefonen inte finns längre (410, BadDeviceToken, Unregistered …): ta bort token.
//     Utan APNS_KEY (lokalt) skickas inget: { status: 0, reason: 'ingen nyckel' }.
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Apples token: ES256-JWT, giltig i en timme. En ny var 50:e minut.
let jwt = null, jwtT = 0, jwtNyckel = '';
export async function apnsJwt(env) {
  const now = Math.floor(Date.now() / 1000);
  if (jwt && jwtNyckel === env.APNS_KEY && now - jwtT < 50 * 60) return jwt;
  const pem = String(env.APNS_KEY || '').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const huvud = enc({ alg: 'ES256', kid: env.APNS_KEY_ID }), kropp = enc({ iss: env.TEAM_ID, iat: now });
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(`${huvud}.${kropp}`));
  jwt = `${huvud}.${kropp}.${b64u(sig)}`; jwtT = now; jwtNyckel = env.APNS_KEY;
  return jwt;
}

const DOD = /BadDeviceToken|DeviceTokenNotForTopic|Unregistered|ExpiredToken/;
export async function skickaPush(env, token, { title, body, data = null, grupp = '', giltig = 2 * 3600 } = {}) {
  if (!env.APNS_KEY) return { status: 0, reason: 'ingen nyckel', glom: false };
  try {
    const host = env.APNS_HOST || 'https://api.push.apple.com';
    const r = await fetch(`${host}/3/device/${token}`, {
      method: 'POST',
      headers: {
        authorization: `bearer ${await apnsJwt(env)}`, 'apns-topic': env.TOPIC || 'io.eightbitcat.computerstoretycoon',
        'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + giltig),
        'content-type': 'application/json', ...(grupp ? { 'apns-collapse-id': grupp } : {}),
      },
      // data (kompiskod, rumskod) läser appen när man trycker på notisen (pushNotificationActionPerformed)
      body: JSON.stringify({ aps: { alert: { title, body }, sound: 'default', ...(grupp ? { 'thread-id': grupp } : {}) }, ...(data || {}) }),
    });
    if (r.status === 200) return { status: 200, reason: '', glom: false };
    const fel = await r.json().catch(() => ({}));
    return { status: r.status, reason: fel.reason || '', glom: r.status === 410 || DOD.test(fel.reason || '') };
  } catch (e) { return { status: 0, reason: String((e && e.message) || e), glom: false }; }
}
