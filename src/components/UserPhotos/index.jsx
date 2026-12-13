import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardHeader,
  CardMedia,
  CardContent,
  Typography,
  Divider,
  List,
  ListItem,
  CircularProgress,
  TextField,
} from "@mui/material";
import { Link, useParams } from "react-router-dom";
import fetchModel, { postModel } from "../../lib/fetchModelData";
import imagesData from "../../images/imagesData";
import "./styles.css";

/**
 * Helper to get image source, with fallback to backend server.
 */
function getImageSrc(fileName) {
  if (imagesData && imagesData[fileName]) {
    return imagesData[fileName];
  }
  try {
    return require(`../../images/${fileName}`);
  } catch (e) {
    return `http://localhost:3001/images/${fileName}`;
  }
}

/**
 * Helper to format date strings into a user-friendly format.
 */
function formatDateTime(dateTimeString) {
  if (!dateTimeString) return "";
  const isoString = dateTimeString.includes(" ")
    ? dateTimeString.replace(" ", "T")
    : dateTimeString;
  const date = new Date(isoString);
  if (isNaN(date.getTime())) {
    return dateTimeString;
  }
  return date.toLocaleString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/**
 * Define UserPhotos, a React component of the Photo Sharing App.
 */
function UserPhotos({ refreshTrigger, onCommentAdded }) {
  const { userId } = useParams();
  const [photos, setPhotos] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [commentInputs, setCommentInputs] = useState({});
  const [commentErrors, setCommentErrors] = useState({});
  const [submittingPhotoId, setSubmittingPhotoId] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchModel(`/user/${userId}`),
      fetchModel(`/photosOfUser/${userId}`),
    ])
      .then(([userRes, photosRes]) => {
        setUser(userRes.data);
        const sortedPhotos = [...(photosRes.data || [])].sort(
          (a, b) => new Date(b.date_time) - new Date(a.date_time)
        );
        setPhotos(sortedPhotos);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "Failed to load photos.");
        setLoading(false);
      });
  }, [userId, refreshTrigger]);

  const handleCommentChange = (photoId, value) => {
    setCommentInputs((prev) => ({ ...prev, [photoId]: value }));
    if (commentErrors[photoId]) {
      setCommentErrors((prev) => ({ ...prev, [photoId]: "" }));
    }
  };

  const handleAddComment = async (e, photoId) => {
    e.preventDefault();
    const text = commentInputs[photoId] || "";
    if (!text.trim()) {
      setCommentErrors((prev) => ({
        ...prev,
        [photoId]: "Please enter a non-empty comment.",
      }));
      return;
    }

    setSubmittingPhotoId(photoId);
    setCommentErrors((prev) => ({ ...prev, [photoId]: "" }));

    try {
      const res = await postModel(`/commentsOfPhoto/${photoId}`, {
        comment: text.trim(),
      });
      const newComment = res.data;
      setPhotos((prevPhotos) =>
        prevPhotos.map((photo) =>
          photo._id === photoId
            ? { ...photo, comments: [...(photo.comments || []), newComment] }
            : photo
        )
      );
      setCommentInputs((prev) => ({ ...prev, [photoId]: "" }));
      if (onCommentAdded) {
        onCommentAdded();
      }
    } catch (err) {
      setCommentErrors((prev) => ({
        ...prev,
        [photoId]: err.message || "Failed to add comment.",
      }));
    } finally {
      setSubmittingPhotoId(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !user) {
    return (
      <Typography variant="h6" color="error" sx={{ p: 2 }}>
        {error || "User not found."}
      </Typography>
    );
  }

  return (
    <Box sx={{ p: 2, height: "100%", overflowY: "auto" }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 600 }}>
        Photos of {user.first_name} {user.last_name}
      </Typography>
      <Divider sx={{ mb: 3 }} />

      {!photos || photos.length === 0 ? (
        <Typography variant="body1" color="text.secondary">
          This user has no photos.
        </Typography>
      ) : (
        photos.map((photo) => (
          <Card
            key={photo._id}
            variant="outlined"
            sx={{ mb: 4, borderRadius: 2, boxShadow: 1 }}
          >
            <CardHeader
              title={
                <Typography variant="subtitle1" color="text.secondary">
                  Uploaded: {formatDateTime(photo.date_time)}
                </Typography>
              }
            />
            <CardMedia
              component="img"
              image={getImageSrc(photo.file_name)}
              alt={`Photo by ${user.first_name}`}
              sx={{
                maxHeight: 500,
                objectFit: "contain",
                backgroundColor: "#f5f5f5",
              }}
            />
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
                Comments ({photo.comments ? photo.comments.length : 0})
              </Typography>
              <Divider sx={{ mb: 1.5 }} />

              {photo.comments && photo.comments.length > 0 ? (
                <List disablePadding>
                  {photo.comments.map((comment) => (
                    <ListItem
                      key={comment._id}
                      alignItems="flex-start"
                      sx={{
                        px: 1,
                        py: 1,
                        borderBottom: "1px solid #f0f0f0",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          width: "100%",
                          mb: 0.5,
                        }}
                      >
                        <Link
                          to={`/users/${comment.user._id}`}
                          style={{
                            textDecoration: "none",
                            color: "#1976d2",
                            fontWeight: 600,
                          }}
                        >
                          {comment.user.first_name} {comment.user.last_name}
                        </Link>
                        <Typography variant="caption" color="text.secondary">
                          {formatDateTime(comment.date_time)}
                        </Typography>
                      </Box>
                      <Typography variant="body2" color="text.primary">
                        {comment.comment}
                      </Typography>
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontStyle: "italic", mt: 1 }}
                >
                  No comments for this photo yet.
                </Typography>
              )}

              {/* Add Comment Form for this photo */}
              <Box
                component="form"
                onSubmit={(e) => handleAddComment(e, photo._id)}
                sx={{ mt: 2, pt: 1.5, borderTop: "1px solid #eeeeee" }}
              >
                {commentErrors[photo._id] && (
                  <Alert severity="error" sx={{ mb: 1.5 }}>
                    {commentErrors[photo._id]}
                  </Alert>
                )}
                <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
                  <TextField
                    size="small"
                    fullWidth
                    label="Add a comment"
                    placeholder="Write a comment on this photo..."
                    value={commentInputs[photo._id] || ""}
                    onChange={(e) => handleCommentChange(photo._id, e.target.value)}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    size="medium"
                    disabled={submittingPhotoId === photo._id}
                    sx={{ textTransform: "none", whiteSpace: "nowrap", fontWeight: 600 }}
                  >
                    {submittingPhotoId === photo._id ? "Posting..." : "Post"}
                  </Button>
                </Box>
              </Box>
            </CardContent>
          </Card>
        ))
      )}
    </Box>
  );
}

export default UserPhotos;
