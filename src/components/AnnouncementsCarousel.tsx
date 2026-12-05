import { Box, Card, Chip } from "@mui/material";
import AnnouncementOutlinedIcon from "@mui/icons-material/AnnouncementOutlined";
import Typography from "./Typography";
import useAnnouncements from "../hooks/useAnnouncements";
import ContentCarousel from "./ContentCarousel";

export default function AnnouncementsCarousel() {
  const { announcements, loading, error } = useAnnouncements();

  return (
    <ContentCarousel
      items={announcements}
      loading={loading}
      error={error}
      title="Announcements"
      topLabel="STORE UPDATES"
      ariaLabel="Store announcements"
      itemLabel="announcements"
      getKey={(announcement) => announcement.id}
      renderItem={(announcement) => (
        <Card
          elevation={0}
          sx={{
            height: "100%",
            minHeight: 300,
            overflow: "hidden",
            position: "relative",
            borderRadius: 2.5,
            color: "#173f72",
            bgcolor: "#fff",
            border: "1px solid rgba(11,77,186,0.16)",
            boxShadow: "0 8px 24px rgba(11,77,186,0.1)",
          }}
        >
          <Box
            aria-hidden="true"
            sx={{
              position: "absolute",
              top: -55,
              right: -40,
              width: 180,
              height: 180,
              borderRadius: "50%",
              border: "1px solid rgba(11,77,186,0.08)",
              boxShadow:
                "0 0 0 18px rgba(11,77,186,0.025), 0 0 0 38px rgba(11,77,186,0.02)",
            }}
          />
          <Box
            sx={{
              position: "relative",
              zIndex: 1,
              display: "flex",
              flexDirection: "column",
              minHeight: 300,
              p: { xs: 2.5, sm: 3 },
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Chip
                label="ANNOUNCEMENT"
                size="small"
                sx={{
                  bgcolor: "#eef4ff",
                  color: "#0b4dba",
                  fontWeight: 800,
                }}
              />
              <AnnouncementOutlinedIcon
                aria-hidden="true"
                sx={{ color: "#0b4dba", fontSize: 28 }}
              />
            </Box>
            <Typography
              component="h2"
              fontSize={28}
              fontWeight={900}
              lineHeight={1.05}
              letterSpacing={-0.6}
              color="inherit"
              mt={3}
            >
              {announcement.title}
            </Typography>
            {announcement.description && (
              <Typography
                fontSize={14}
                fontWeight={500}
                lineHeight={1.5}
                color="#475569"
                mt={1.25}
                sx={{ flexGrow: 1 }}
              >
                {announcement.description}
              </Typography>
            )}
            <Box
              sx={{
                mt: "auto",
                pt: 2,
                borderTop: "1px solid rgba(11,77,186,0.12)",
              }}
            >
              <Typography fontSize={13} fontWeight={700} color="#0b4dba">
                IJS Stationery · ECR
              </Typography>
            </Box>
          </Box>
        </Card>
      )}
    />
  );
}
