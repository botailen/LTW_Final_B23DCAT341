import React, { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  Typography,
  Button,
  Box,
  Divider,
  Grid,
  CircularProgress,
} from "@mui/material";
import { Link, useParams } from "react-router-dom";
import fetchModel from "../../lib/fetchModelData";
import "./styles.css";

/**
 * Define UserDetail, a React component of Project 4 / Lab 2.
 */
function UserDetail() {
  const { userId } = useParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetchModel(`/user/${userId}`)
      .then((response) => {
        setUser(response.data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "Failed to load user details.");
        setUser(null);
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

  if (error || !user) {
    return (
      <Typography variant="h6" color="error" sx={{ p: 2 }}>
        {error || "User not found."}
      </Typography>
    );
  }

  return (
    <Box sx={{ p: 2, height: "100%", overflowY: "auto" }}>
      <Card variant="outlined" sx={{ borderRadius: 2, boxShadow: 1 }}>
        <CardContent sx={{ p: 3 }}>
          <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 600 }}>
            {user.first_name} {user.last_name}
          </Typography>
          <Divider sx={{ mb: 3 }} />

          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" color="text.secondary">
                Occupation
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500, mt: 0.5 }}>
                {user.occupation || "N/A"}
              </Typography>
            </Grid>

            <Grid item xs={12} sm={6}>
              <Typography variant="subtitle2" color="text.secondary">
                Location
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 500, mt: 0.5 }}>
                {user.location || "N/A"}
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <Typography variant="subtitle2" color="text.secondary">
                Description
              </Typography>
              <Typography
                variant="body1"
                sx={{
                  mt: 0.5,
                  p: 1.5,
                  backgroundColor: "#f9f9f9",
                  borderRadius: 1,
                  fontStyle: "italic",
                }}
                dangerouslySetInnerHTML={{ __html: user.description || "" }}
              />
            </Grid>
          </Grid>

          <Box sx={{ mt: 4, display: "flex", justifyContent: "flex-end" }}>
            <Button
              variant="contained"
              color="primary"
              component={Link}
              to={`/photos/${user._id}`}
              sx={{ textTransform: "none", fontWeight: 600, px: 3 }}
            >
              View Photos
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}

export default UserDetail;
