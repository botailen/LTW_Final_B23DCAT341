import React, { useEffect, useState } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  Toolbar,
  Typography,
} from "@mui/material";
import { useMatch } from "react-router-dom";
import fetchModel, { uploadFile } from "../../lib/fetchModelData";
import "./styles.css";

/**
 * Define TopBar, a React component of the Photo Sharing App.
 */
function TopBar({ loggedInUser, onLogout, onPhotoUploaded }) {
  const userDetailMatch = useMatch("/users/:userId");
  const userPhotosMatch = useMatch("/photos/:userId");
  const userCommentsMatch = useMatch("/comments/:userId");

  const currentUserId =
    userDetailMatch?.params.userId ||
    userPhotosMatch?.params.userId ||
    userCommentsMatch?.params.userId;

  const [currentUser, setCurrentUser] = useState(null);

  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadSuccessOpen, setUploadSuccessOpen] = useState(false);

  useEffect(() => {
    if (loggedInUser && currentUserId) {
      fetchModel(`/user/${currentUserId}`)
        .then((res) => {
          setCurrentUser(res.data);
        })
        .catch(() => {
          setCurrentUser(null);
        });
    } else {
      setCurrentUser(null);
    }
  }, [loggedInUser, currentUserId]);

  let contextText = "";
  if (loggedInUser && currentUser) {
    if (userDetailMatch) {
      contextText = `${currentUser.first_name} ${currentUser.last_name}`;
    } else if (userPhotosMatch) {
      contextText = `Photos of ${currentUser.first_name} ${currentUser.last_name}`;
    } else if (userCommentsMatch) {
      contextText = `Comments by ${currentUser.first_name} ${currentUser.last_name}`;
    }
  }

  const handleOpenUpload = () => {
    setSelectedFile(null);
    setUploadError("");
    setUploadDialogOpen(true);
  };

  const handleCloseUpload = () => {
    if (!uploading) {
      setUploadDialogOpen(false);
    }
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) {
      setUploadError("Please select an image file to upload.");
      return;
    }

    setUploadError("");
    setUploading(true);
    try {
      const res = await uploadFile("/photos/new", selectedFile, "uploadedphoto");
      setUploadDialogOpen(false);
      setSelectedFile(null);
      setUploadSuccessOpen(true);
      if (onPhotoUploaded) {
        onPhotoUploaded(res.data);
      }
    } catch (err) {
      setUploadError(err.message || "Failed to upload photo.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <AppBar className="topbar-appBar" position="absolute">
        <Toolbar
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
          }}
        >
          <Typography variant="h6" color="inherit" noWrap>
            DươngAnh Vũ_B23DCAT341
          </Typography>

          {loggedInUser ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              {contextText && (
                <Typography
                  variant="subtitle1"
                  color="inherit"
                  sx={{ display: { xs: "none", md: "block" }, opacity: 0.9 }}
                >
                  {contextText}
                </Typography>
              )}
              <Typography variant="subtitle1" color="inherit" sx={{ fontWeight: 600 }}>
                Hi {loggedInUser.first_name}
              </Typography>
              <Button
                variant="contained"
                color="secondary"
                size="small"
                onClick={handleOpenUpload}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                Add Photo
              </Button>
              <Button
                variant="outlined"
                color="inherit"
                size="small"
                onClick={onLogout}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                Logout
              </Button>
            </Box>
          ) : (
            <Typography variant="h6" color="inherit">
              Please Login
            </Typography>
          )}
        </Toolbar>
      </AppBar>

      <Dialog open={uploadDialogOpen} onClose={handleCloseUpload} fullWidth maxWidth="xs">
        <DialogTitle>Upload New Photo</DialogTitle>
        <DialogContent>
          {uploadError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {uploadError}
            </Alert>
          )}
          <Box sx={{ mt: 1 }}>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                setUploadError("");
                setSelectedFile(e.target.files?.[0] || null);
              }}
            />
            {selectedFile && (
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Selected: {selectedFile.name}
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseUpload} disabled={uploading}>
            Cancel
          </Button>
          <Button
            onClick={handleUploadSubmit}
            variant="contained"
            disabled={uploading}
          >
            {uploading ? "Uploading..." : "Upload"}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={uploadSuccessOpen}
        autoHideDuration={3000}
        onClose={() => setUploadSuccessOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setUploadSuccessOpen(false)}
          severity="success"
          variant="filled"
        >
          Photo uploaded successfully!
        </Alert>
      </Snackbar>
    </>
  );
}

export default TopBar;
