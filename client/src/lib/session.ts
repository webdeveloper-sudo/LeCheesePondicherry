/** True when a JWT's expiry has passed. Tokens that can't be read are left for the server to judge. */
export function isTokenExpired(token?: string): boolean {
  try {
    const payload = (token || "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" && exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}
