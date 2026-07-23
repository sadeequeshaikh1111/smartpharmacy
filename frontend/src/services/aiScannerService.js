import apiClient from "../api/apiclient";

export const scanDocument = async (file, documentType = "pharmacy_purchase") => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("document_type", documentType);

  return apiClient.post("/ai/scan-document", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};