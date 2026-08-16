export const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('adminToken');
  
  const headers = {
    ...options.headers,
  } as Record<string, string>;

  // Only add Content-Type if it's not FormData (browser sets it automatically for FormData)
  if (!(options.body instanceof FormData)) {
    if (!headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (response.status === 401 || response.status === 403) {
    // We could handle global logout here, but letting individual components handle it is also fine.
  }

  return response;
};
