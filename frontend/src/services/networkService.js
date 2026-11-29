import { apiRequest } from "./apiClient";

export async function configureNetwork(profile) {
  return apiRequest("/api/network/configure", {
    method: "POST",
    body: JSON.stringify(profile)
  });
}