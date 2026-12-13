import React, { useEffect, useState } from "react";
import {
  Divider,
  List,
  ListItemButton,
  ListItemText,
  Typography,
  Box,
  Chip,
  CircularProgress,
} from "@mui/material";
import { Link, useLocation, useNavigate } from "react-router-dom";
import fetchModel from "../../lib/fetchModelData";
import "./styles.css";

/**
 * Define UserList, a React component of the Photo Sharing App.
 */
function UserList({ loggedInUser, refreshTrigger }) {
  const [users, setUsers] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loggedInUser) {
      setUsers([]);
      setCounts({});
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetchModel("/user/list").catch(() => ({ data: [] })),
      fetchModel("/user/counts").catch(() => ({ data: {} })),
    ])
      .then(([usersRes, countsRes]) => {
        if (cancelled) return;
        setUsers(usersRes.data || []);
        setCounts(countsRes.data || {});
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to load users:", err);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loggedInUser, refreshTrigger]);

  if (!loggedInUser) {
    return (
      <Box sx={{ width: "100%", height: "100%", p: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
          Users
        </Typography>
        <Divider sx={{ mb: 2 }} />
        <Typography variant="body2" color="text.secondary">
          Please login to view users.
        </Typography>
      </Box>
    );
  }

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", p: 3 }}>
        <CircularProgress size={24} />
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", height: "100%", overflowY: "auto" }}>
      <Typography variant="h6" sx={{ p: 2, fontWeight: 600 }}>
        Users
      </Typography>
      <Divider />
      <List component="nav" disablePadding>
        {users.map((item) => {
          const isSelected =
            location.pathname === `/users/${item._id}` ||
            location.pathname === `/photos/${item._id}` ||
            location.pathname === `/comments/${item._id}`;

          const userCounts = counts[item._id] || { photos: 0, comments: 0 };
          const photoCount = userCounts.photos;
          const commentCount = userCounts.comments;

          return (
            <React.Fragment key={item._id}>
              <ListItemButton
                component={Link}
                to={`/users/${item._id}`}
                selected={isSelected}
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  py: 1.5,
                }}
              >
                <ListItemText
                  primary={`${item.first_name} ${item.last_name}`}
                  primaryTypographyProps={{
                    fontWeight: isSelected ? "bold" : "normal",
                    noWrap: true,
                  }}
                  sx={{ mr: 1 }}
                />
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    flexShrink: 0,
                    gap: 0.5,
                  }}
                >
                  {/* Green Count Bubble: Number of Photos */}
                  <Chip
                    label={photoCount}
                    size="small"
                    sx={{
                      backgroundColor: "#2e7d32",
                      color: "#ffffff",
                      fontWeight: "bold",
                      fontSize: "0.75rem",
                      height: 22,
                      minWidth: 26,
                      "& .MuiChip-label": { px: 0.8 },
                    }}
                    title={`${photoCount} photo(s)`}
                  />

                  {/* Red Count Bubble: Number of Comments Authored */}
                  <Chip
                    label={commentCount}
                    size="small"
                    clickable
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      navigate(`/comments/${item._id}`);
                    }}
                    sx={{
                      backgroundColor: "#d32f2f",
                      color: "#ffffff",
                      fontWeight: "bold",
                      fontSize: "0.75rem",
                      height: 22,
                      minWidth: 26,
                      cursor: "pointer",
                      "&:hover": {
                        backgroundColor: "#b71c1c",
                      },
                      "& .MuiChip-label": { px: 0.8 },
                    }}
                    title={`Click to view ${commentCount} comment(s) by ${item.first_name}`}
                  />
                </Box>
              </ListItemButton>
              <Divider />
            </React.Fragment>
          );
        })}
      </List>
    </Box>
  );
}

export default UserList;
