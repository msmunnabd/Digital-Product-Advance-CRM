// Central API Configuration
// Using relative paths ensures automatic compatibility across localhost, cPanel subdomains, and Cloudflare/Ngrok tunnels.
export const API_BASE = '';

export const getApiUrl = (path: string): string => {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${clean}`;
};
