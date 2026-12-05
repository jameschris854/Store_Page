import { Box, Card, Chip } from "@mui/material";
import Typography from "./Typography";
import useAnnouncements from "../hooks/useAnnouncements";
import ContentCarousel from "./ContentCarousel";

const announcementThemes = [
  {
    text: "#312e81",
    background: "#eef2ff",
    border: "#c7d2fe",
    shadow: "rgba(67,56,202,0.14)",
    label: "#5b5fc7",
    visual: "linear-gradient(135deg, #4f46e5, #8b5cf6)",
    sparkle: "#a5f3fc",
    megaphone: "#e0e7ff",
    outline: "#3730a3",
    handle: "#67e8f9",
  },
  {
    text: "#164e63",
    background: "#ecfeff",
    border: "#a5f3fc",
    shadow: "rgba(8,145,178,0.14)",
    label: "#0e7490",
    visual: "linear-gradient(135deg, #0891b2, #22d3ee)",
    sparkle: "#fef08a",
    megaphone: "#cffafe",
    outline: "#155e75",
    handle: "#67e8f9",
  },
  {
    text: "#881337",
    background: "#fff1f2",
    border: "#fecdd3",
    shadow: "rgba(225,29,72,0.13)",
    label: "#e11d48",
    visual: "linear-gradient(135deg, #be123c, #fb7185)",
    sparkle: "#fef08a",
    megaphone: "#ffe4e6",
    outline: "#881337",
    handle: "#fda4af",
  },
  {
    text: "#1e3a8a",
    background: "#eff6ff",
    border: "#bfdbfe",
    shadow: "rgba(37,99,235,0.14)",
    label: "#2563eb",
    visual: "linear-gradient(135deg, #2563eb, #0ea5e9)",
    sparkle: "#bae6fd",
    megaphone: "#dbeafe",
    outline: "#1e40af",
    handle: "#7dd3fc",
  },
] as const;

export default function AnnouncementsCarousel() {
  const { announcements, loading, error } = useAnnouncements();
  const isSingleAnnouncement = announcements.length === 1;

  return (
    <ContentCarousel
      items={announcements}
      loading={loading}
      error={error}
      fullWidthWhenSingle
      title="Announcements"
      topLabel="STORE UPDATES"
      ariaLabel="Store announcements"
      itemLabel="announcements"
      getKey={(announcement) => announcement.id}
      renderItem={(announcement, index) => {
        const theme = announcementThemes[index % announcementThemes.length];

        return (
        <Card
          elevation={0}
          sx={{
            height: "100%",
            overflow: "hidden",
            borderRadius: 3,
            color: theme.text,
            bgcolor: theme.background,
            border: `1px solid ${theme.border}`,
            boxShadow: `0 8px 24px ${theme.shadow}`,
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: isSingleAnnouncement
                ? { xs: "column-reverse", sm: "row" }
                : "column-reverse",
              minHeight: isSingleAnnouncement
                ? { xs: 250, sm: 180 }
                : { xs: 250, sm: 220 },
            }}
          >
            <Box
              sx={{
                flex: "1 1 auto",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                p: { xs: 2.5, sm: 3 },
              }}
            >
              <Chip
                label="STORE UPDATE"
                size="small"
                sx={{
                  alignSelf: "flex-start",
                  bgcolor: theme.label,
                  color: "#fff",
                  fontWeight: 800,
                  letterSpacing: 0.4,
                }}
              />
              <Typography
                component="h2"
                sx={{
                  fontSize: { xs: 24, sm: 27, md: 30 },
                  fontWeight: 900,
                  lineHeight: 1.08,
                  letterSpacing: -0.5,
                  color: theme.text,
                  mt: 1.5,
                }}
              >
                {announcement.title}
              </Typography>
              {announcement.description && (
                <Typography
                  sx={{
                    fontSize: { xs: 14, sm: 15 },
                    fontWeight: 500,
                    lineHeight: 1.45,
                    color: "#475569",
                    mt: 1,
                  }}
                >
                  {announcement.description}
                </Typography>
              )}
            </Box>
            <Box
              aria-hidden="true"
              sx={{
                position: "relative",
                flex: isSingleAnnouncement ? { sm: "0 0 190px" } : "0 0 auto",
                minHeight: isSingleAnnouncement
                  ? { xs: 96, sm: "auto" }
                  : 90,
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
                background:
                  `radial-gradient(circle at 75% 22%, rgba(255,255,255,0.3) 0 10px, transparent 11px), ${theme.visual}`,
              }}
            >
              <Box
                component="svg"
                viewBox="0 0 220 150"
                sx={{
                  position: "relative",
                  width: { xs: 150, sm: 190 },
                  height: { xs: 100, sm: 140 },
                  overflow: "visible",
                }}
              >
                <path
                  className="announcement-poster__sparkle"
                  d="m177 17 5 11 12 2-9 8 2 12-10-6-10 6 2-12-9-8 12-2z"
                  fill={theme.sparkle}
                />
                <g className="announcement-poster__megaphone">
                  <path
                    d="M75 48 151 25v84L75 86z"
                    fill={theme.megaphone}
                    stroke={theme.outline}
                    strokeLinejoin="round"
                    strokeWidth="5"
                  />
                  <rect
                    x="51"
                    y="47"
                    width="30"
                    height="42"
                    rx="5"
                    fill={theme.outline}
                  />
                  <path
                    d="m77 84 13 43h22L98 79"
                    fill={theme.handle}
                    stroke={theme.outline}
                    strokeLinejoin="round"
                    strokeWidth="5"
                  />
                  <path
                    d="M164 47q19 19 0 38m12-51q29 31 0 64"
                    fill="none"
                    stroke="#fff"
                    strokeLinecap="round"
                    strokeWidth="6"
                  />
                </g>
                <path
                  className="announcement-poster__sparkle announcement-poster__sparkle--delayed"
                  d="m34 24 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"
                  fill={theme.sparkle}
                />
              </Box>
            </Box>
          </Box>
        </Card>
        );
      }}
    />
  );
}
