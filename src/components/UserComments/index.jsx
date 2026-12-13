import React, { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardMedia,
  CardContent,
  Typography,
  Divider,
  CircularProgress,
} from "@mui/material";
import { useParams, useNavigate } from "react-router-dom";
import fetchModel from "../../lib/fetchModelData";
import imagesData from "../../images/imagesData";
import "./styles.css";

/**
 * Helper to get image source, with fallback.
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
 * UserComments Component - Extra Credit View.
 * Displays all comments authored by a specified user.
 * Each comment shows a small thumbnail of the photo and the comment text.
 * Clicking on the comment or photo switches to the photo's view.
 */
function UserComments() {
  const { userId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    fetchModel(`/commentsOfUser/${userId}`)
      .then((response) => {
        setData(response.data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "Failed to load comments.");
        setData(null);
        setLoading(false);
      });
  }, [userId]);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || !data || !data.user) {
    return (
      <Typography variant="h6" color="error" sx={{ p: 2 }}>
        {error || "User or comments not found."}
      </Typography>
    );
  }

  const { user, comments } = data;

  const handleCardClick = (photoUserId) => {
    navigate(`/photos/${photoUserId}`);
  };

  return (
    <Box sx={{ p: 2, height: "100%", overflowY: "auto" }}>
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 600 }}>
        Comments by {user.first_name} {user.last_name}
      </Typography>
      <Divider sx={{ mb: 3 }} />

      {!comments || comments.length === 0 ? (
        <Typography variant="body1" color="text.secondary">
          This user has not authored any comments yet.
        </Typography>
      ) : (
        comments.map((item) => (
          <Card
            key={item._id}
            variant="outlined"
            onClick={() => handleCardClick(item.photo_user_id)}
            sx={{
              display: "flex",
              mb: 2.5,
              borderRadius: 2,
              boxShadow: 1,
              cursor: "pointer",
              transition: "transform 0.15s, box-shadow 0.15s",
              "&:hover": {
                transform: "translateY(-2px)",
                boxShadow: 3,
                borderColor: "#1976d2",
              },
            }}
          >
            {/* Thumbnail of photo on which comment was made */}
            <CardMedia
              component="img"
              image={getImageSrc(item.file_name)}
              alt="Photo thumbnail"
              sx={{
                width: 120,
                height: 120,
                objectFit: "cover",
                backgroundColor: "#f0f0f0",
                flexShrink: 0,
              }}
            />
            <CardContent sx={{ flex: "1 0 auto", p: 2 }}>
              <Typography
                variant="body1"
                sx={{
                  fontWeight: 500,
                  color: "text.primary",
                  mb: 1,
                }}
              >
                &ldquo;{item.comment}&rdquo;
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                Posted on: {formatDateTime(item.date_time)}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: "#1976d2",
                  fontWeight: 600,
                  mt: 0.5,
                  display: "inline-block",
                }}
              >
                Click to view photo & comments &rarr;
              </Typography>
            </CardContent>
          </Card>
        ))
      )}
    </Box>
  );
}

export default UserComments;
