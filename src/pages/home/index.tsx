import CollectionsGrid from "../../components/CollectionsGrid";
import Footer from "../../components/Footer";
import Hero from "../../components/Hero";
import ReviewsCarousel from "../../components/ReviewsCard/ReviewsCard";
import Section from "../../components/Section";
import usePlaceData from "../../hooks/usePlaceData";
import Seo from "../../components/Seo";
import StorePhotos from "../../components/StorePhotos";
import FindUs from "../../components/FindUs";
import OffersCarousel from "../../components/OffersCarousel";
import AnnouncementsCarousel from "../../components/AnnouncementsCarousel";
import ChristmasAvailabilityTile from "../../components/ChristmasAvailabilityTile";

/* ---------------- component ---------------- */
export default function Home() {
 const {loading,placeData} = usePlaceData()
 
  const pageDescription = placeData?.result?.formatted_address
    ? `Visit ${placeData.result.name} at ${placeData.result.formatted_address}. Premium stationery, school and office supplies on ECR.`
    : "Visit IJS Stationery on ECR for premium stationery, toys, gifts and office supplies.";
  return (
    <main>
      <Seo description={pageDescription} />

      {/* ---------------- HERO ---------------- */}
      <Section>
        <Hero />
      </Section>
      {/* ---------------- CHRISTMAS ITEMS ---------------- */}
      <Section>
        <ChristmasAvailabilityTile />
      </Section>
      {/* ---------------- ANNOUNCEMENTS ---------------- */}
      <Section>
        <AnnouncementsCarousel />
      </Section>
      {/* ---------------- OFFERS ---------------- */}
      <Section>
        <OffersCarousel />
      </Section>
      {/* ---------------- COLLECTIONS ---------------- */}
      <CollectionsGrid />

      {/* ---------------- STORE PHOTOS ---------------- */}
      <Section>
        <StorePhotos />
      </Section>

      {/* ---------------- REVIEWS ---------------- */}
      <Section loading={loading}>
        {placeData?.result?.reviews && (<ReviewsCarousel reviews={placeData.result.reviews} />)}
      </Section>

      {/* ---------------- FIND US ---------------- */}
      
      <Section loading={loading}>
        {placeData?.result?.current_opening_hours?.periods && (<FindUs placeData={placeData} /> )}
      </Section>

      {/* ---------------- FOOTER ---------------- */}
      {placeData?.result && <Footer data={placeData?.result} />}
    </main>
  );
}
