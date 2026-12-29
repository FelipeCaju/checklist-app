export function getFunctionPayload(response) {
  return response?.data && typeof response.data === 'object' ? response.data : response;
}
