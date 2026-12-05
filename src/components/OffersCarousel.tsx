import { Card, CardActionArea } from "@mui/material";
import { Link } from "react-router";
import useOffers from "../hooks/useOffers";
import OfferSummary from "./OfferSummary";
import ContentCarousel from "./ContentCarousel";
import { ACCENT, PRIMARY } from "../constants/globals";

export default function OffersCarousel() {
  const { offers, loading, error } = useOffers();

  return (
    <ContentCarousel
      items={offers}
      loading={loading}
      error={error}
      id="current-offers"
      title="Current Offers"
      topLabel="SPECIAL OFFERS"
      ariaLabel="Special offers"
      itemLabel="offers"
      getKey={(offer) => offer.id}
      renderItem={(offer, index) => (
        <Card
          elevation={0}
          sx={{
            height: "100%",
            overflow: "visible",
            borderRadius: 2.5,
            bgcolor: "#fff",
            border: 0,
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            transition: "box-shadow 0.3s ease, transform 0.3s ease",
            "&:hover": {
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              transform: "translateY(-4px)",
            },
          }}
        >
          <CardActionArea
            component={Link}
            to={`/offers/${offer.id}`}
            state={{ offer, isNew: index < 3 }}
            sx={{
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              borderRadius: 2.5,
              "&:focus-visible": {
                outline: "3px solid",
                outlineColor: "primary.main",
                outlineOffset: -3,
              },
            }}
          >
            <OfferSummary
              offer={offer}
              isNew={index < 3}
              color={index % 2 === 0 ? ACCENT : PRIMARY}
            />
          </CardActionArea>
        </Card>
      )}
    />
  );
}
