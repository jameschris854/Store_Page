import { Box, Card, Chip } from "@mui/material";
import Container from "./Container";
import Typography from "./Typography";

export default function ChristmasAvailabilityTile() {
  return (
    <Box component="section" aria-label="Christmas decorations available">
      <Container>
        <Card
          elevation={0}
          sx={{
            position: "relative",
            overflow: "hidden",
            border: "3px solid #d74654",
            borderRadius: 3,
            color: "#154d39",
            background:
              "linear-gradient(135deg, #fff1bd 0%, #fff9e6 58%, #e7f4df 100%)",
            boxShadow: "0 12px 28px rgba(142,54,53,0.15)",
          }}
        >
          <Box
            aria-hidden="true"
            sx={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 8,
              background:
                "repeating-linear-gradient(135deg, #d74654 0 12px, #fff1bd 12px 24px)",
            }}
          />
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              minHeight: { sm: 260 },
              pt: 1,
            }}
          >
            <Box
              sx={{
                order: { xs: 2, sm: 1 },
                flex: "1 1 58%",
                display: "flex",
                alignItems: "center",
                p: { xs: 2, sm: 3.5, md: 4 },
              }}
            >
              <Box sx={{ maxWidth: 620 }}>
                <Chip
                  label="FESTIVE ARRIVALS"
                  size="small"
                  sx={{
                    bgcolor: "#d74654",
                    color: "#fff",
                    fontWeight: 800,
                    letterSpacing: 0.6,
                    transform: "rotate(-2deg)",
                    boxShadow: "0 3px 0 rgba(132,39,50,0.2)",
                  }}
                />
                <Typography
                  component="h2"
                  sx={{
                    fontSize: { xs: 32, sm: 38, md: 46 },
                    textShadow: "2px 2px 0 #f5d877",
                  }}
                  fontWeight={900}
                  lineHeight={0.98}
                  letterSpacing={-1}
                  color="inherit"
                  mt={1.75}
                >
                  Christmas decorations are here!
                </Typography>
                <Typography
                  sx={{ fontSize: { xs: 15, sm: 16, md: 17 } }}
                  lineHeight={1.5}
                  color="#8b3d3f"
                  fontWeight={700}
                  mt={1}
                >
                  Festive finds for a merry season!
                </Typography>
              </Box>
            </Box>
            <Box
              aria-hidden="true"
              sx={{
                order: { xs: 1, sm: 2 },
                flex: { sm: "0 0 42%" },
                minHeight: { xs: 160, sm: 250 },
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <Box
                component="svg"
                viewBox="0 0 320 240"
                aria-hidden="true"
                sx={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  maxWidth: 360,
                  maxHeight: 270,
                  overflow: "visible",
                }}
              >
                <path
                  className="christmas-poster__sparkle"
                  d="m160 8 6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z"
                  fill="#f2b632"
                />
                <g className="christmas-poster__tree">
                  <rect x="151" y="159" width="18" height="48" rx="4" fill="#9b5b36" />
                  <path
                    d="m160 31-37 47h23l-39 45h27l-48 54h148l-48-54h27l-39-45h23z"
                    fill="#16804d"
                    stroke="#105d3a"
                    strokeLinejoin="round"
                    strokeWidth="4"
                  />
                  <circle cx="142" cy="88" r="6" fill="#f5cd55" />
                  <circle cx="176" cy="101" r="6" fill="#e84f5b" />
                  <circle cx="135" cy="131" r="6" fill="#fff0bd" />
                  <circle cx="187" cy="143" r="6" fill="#f5cd55" />
                  <circle cx="158" cy="153" r="6" fill="#e84f5b" />
                </g>
                <g className="christmas-poster__gift christmas-poster__gift--left">
                  <rect x="28" y="164" width="62" height="48" rx="5" fill="#e64d5b" />
                  <path d="M59 164v48M28 180h62" stroke="#ffdf73" strokeWidth="7" />
                  <path
                    d="M59 164c-19-2-17-20-7-17 6 2 7 17 7 17Zm0 0c19-2 17-20 7-17-6 2-7 17-7 17Z"
                    fill="none"
                    stroke="#ffdf73"
                    strokeWidth="4"
                  />
                </g>
                <g className="christmas-poster__gift christmas-poster__gift--right">
                  <rect x="230" y="177" width="58" height="42" rx="5" fill="#277cbd" />
                  <path d="M259 177v42M230 191h58" stroke="#fff1bd" strokeWidth="6" />
                  <path
                    d="M259 177c-16-2-14-17-6-15 5 2 6 15 6 15Zm0 0c16-2 14-17 6-15-5 2-6 15-6 15Z"
                    fill="none"
                    stroke="#fff1bd"
                    strokeWidth="3.5"
                  />
                </g>
                <path
                  className="christmas-poster__sparkle christmas-poster__sparkle--delayed"
                  d="m75 71 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"
                  fill="#e64d5b"
                />
                <path
                  className="christmas-poster__sparkle"
                  d="m242 76 3 7 8 1-6 6 1 8-7-4-7 4 1-8-6-6 8-1z"
                  fill="#f2b632"
                />
              </Box>
              <Box
                sx={{
                  position: "absolute",
                  right: { xs: 16, sm: 20 },
                  top: { xs: 12, sm: 20 },
                  px: 1.25,
                  py: 0.75,
                  border: "2px solid #fff",
                  borderRadius: "999px",
                  bgcolor: "#d74654",
                  color: "#fff",
                  fontSize: 11,
                  fontWeight: 900,
                  letterSpacing: 0.5,
                  transform: "rotate(7deg)",
                  boxShadow: "0 3px 0 rgba(132,39,50,0.2)",
                }}
              >
                NOW IN STORE
              </Box>
            </Box>
          </Box>
        </Card>
      </Container>
    </Box>
  );
}
