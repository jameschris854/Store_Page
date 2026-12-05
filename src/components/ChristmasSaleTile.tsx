import { Box, Button, Card, Chip } from "@mui/material";
import CardGiftcardOutlinedIcon from "@mui/icons-material/CardGiftcardOutlined";
import Container from "./Container";
import Typography from "./Typography";

export default function ChristmasSaleTile() {
  return (
    <Box component="section" aria-label="Christmas sale">
      <Container>
        <Card
          elevation={0}
          sx={{
            position: "relative",
            minHeight: 230,
            overflow: "hidden",
            borderRadius: 3,
            color: "#fff",
            background:
              "linear-gradient(112deg, #123f32 0%, #17634a 58%, #9c2f3c 100%)",
            boxShadow: "0 12px 30px rgba(18,63,50,0.2)",
          }}
        >
          <Box
            aria-hidden="true"
            sx={{
              position: "absolute",
              top: -105,
              right: { xs: -80, sm: 12, md: 68 },
              width: 300,
              height: 300,
              borderRadius: "50%",
              border: "1px solid rgba(255,255,255,0.18)",
              boxShadow:
                "0 0 0 24px rgba(255,255,255,0.04), 0 0 0 52px rgba(255,255,255,0.025)",
            }}
          />
          <Box
            sx={{
              position: "relative",
              zIndex: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              minHeight: 230,
              p: { xs: 2.5, sm: 3.5, md: 4 },
            }}
          >
            <Box sx={{ maxWidth: 620 }}>
              <Chip
                label="SEASONAL FEATURE"
                size="small"
                sx={{
                  bgcolor: "#f6d98b",
                  color: "#4b3420",
                  fontWeight: 800,
                }}
              />
              <Typography
                component="h2"
                fontSize={36}
                fontWeight={900}
                lineHeight={1.05}
                color="inherit"
                mt={2}
              >
                Christmas Sale
              </Typography>
              <Typography
                fontSize={15}
                lineHeight={1.5}
                color="rgba(255,255,255,0.9)"
                mt={1}
              >
                Celebrate the season with festive savings at IJS Stationery.
              </Typography>
              <Button
                component="a"
                href="#current-offers"
                variant="contained"
                sx={{
                  mt: 2.5,
                  bgcolor: "#f6d98b",
                  color: "#193c30",
                  fontWeight: 800,
                  "&:hover": { bgcolor: "#f0ca69" },
                }}
              >
                Explore current offers
              </Button>
            </Box>
            <CardGiftcardOutlinedIcon
              aria-hidden="true"
              sx={{
                display: { xs: "none", sm: "block" },
                position: "relative",
                mr: { sm: 2, md: 7 },
                color: "#f6d98b",
                fontSize: { sm: 76, md: 104 },
                filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.18))",
              }}
            />
          </Box>
        </Card>
      </Container>
    </Box>
  );
}
