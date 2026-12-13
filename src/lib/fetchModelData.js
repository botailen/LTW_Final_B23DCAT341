/**
 * fetchModel - Fetch a model from the web server.
 *
 * @param {string} url      The URL to issue the GET request.
 * @returns {Promise}       A Promise that resolves with an object containing { data: ... }
 */
export const SERVER_URL = "http://localhost:3001";

function buildTargetUrl(url) {
  return url.startsWith("http")
    ? url
    : `${SERVER_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

async function parseResponse(response) {
  const text = await response.text();
  if (!response.ok) {
    const error = new Error(text || response.statusText);
    error.status = response.status;
    throw error;
  }
  if (!text) {
    return { data: null };
  }
  try {
    return { data: JSON.parse(text) };
  } catch (e) {
    return { data: text };
  }
}

function fetchModel(url, options = {}) {
  return fetch(buildTargetUrl(url), {
    credentials: "include",
    ...options,
  }).then(parseResponse);
}

export function postModel(url, body = {}) {
  return fetch(buildTargetUrl(url), {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  }).then(parseResponse);
}

export function uploadFile(url, file, fieldName = "uploadedphoto") {
  const formData = new FormData();
  formData.append(fieldName, file);
  return fetch(buildTargetUrl(url), {
    method: "POST",
    credentials: "include",
    body: formData,
  }).then(parseResponse);
}

export default fetchModel;
