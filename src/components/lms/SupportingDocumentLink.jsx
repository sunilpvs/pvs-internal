import React, { useState } from "react";
import { toast } from "react-hot-toast";
import { leaveService } from "../../services/lms/leaveService";

const SupportingDocumentLink = ({ requestId }) => {
  const [viewing, setViewing] = useState(false);

  const handleView = async () => {
    if (viewing) return;
    const documentTab = window.open("", "_blank");
    if (!documentTab) {
      toast.error("Allow pop-ups to view the supporting document.");
      return;
    }

    documentTab.opener = null;
    setViewing(true);
    let objectUrl;
    try {
      const response = await leaveService.downloadSupportingDocument(requestId);
      objectUrl = URL.createObjectURL(response.data);
      documentTab.addEventListener("load", () => URL.revokeObjectURL(objectUrl), { once: true });
      documentTab.location.href = objectUrl;
    } catch (error) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      documentTab.close();
      toast.error(leaveService.getErrorMessage(error, "Unable to open the supporting document."));
    } finally {
      setViewing(false);
    }
  };

  return (
    <button type="button" className="lms-link-btn" onClick={handleView} disabled={viewing}>
      {viewing ? "Opening document..." : "View document"}
    </button>
  );
};

export default SupportingDocumentLink;
