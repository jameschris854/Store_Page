import { useCallback, useEffect, useMemo, useState } from "react";
import type { Key, ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { Box, IconButton, Skeleton } from "@mui/material";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import Container from "./Container";
import SectionTitle from "./Section/Title";

type Props<T> = {
  items: T[];
  loading: boolean;
  error: string | null;
  id?: string;
  title: string;
  topLabel: string;
  ariaLabel: string;
  itemLabel: string;
  getKey: (item: T) => Key;
  renderItem: (item: T, index: number) => ReactNode;
};

export default function ContentCarousel<T>({
  items,
  loading,
  error,
  id,
  title,
  topLabel,
  ariaLabel,
  itemLabel,
  getKey,
  renderItem,
}: Props<T>) {
  const [isScrollable, setIsScrollable] = useState(false);
  const carouselOptions = useMemo(
    () => ({ loop: items.length > 1, align: "start" as const }),
    [items.length]
  );
  const plugins = useMemo(
    () => [Autoplay({ delay: 5_000, stopOnInteraction: true })],
    []
  );
  const [emblaRef, emblaApi] = useEmblaCarousel(carouselOptions, plugins);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;

    const updateScrollable = () => {
      setIsScrollable(emblaApi.canScrollNext() || emblaApi.canScrollPrev());
    };

    updateScrollable();
    emblaApi.on("reInit", updateScrollable);
    emblaApi.on("select", updateScrollable);

    return () => {
      emblaApi.off("reInit", updateScrollable);
      emblaApi.off("select", updateScrollable);
    };
  }, [emblaApi]);

  useEffect(() => {
    const autoplay = emblaApi?.plugins().autoplay;
    if (!autoplay || !isScrollable) return;

    autoplay.play();
    return () => autoplay.stop();
  }, [emblaApi, isScrollable]);

  if (!loading && (error || items.length === 0)) return null;

  return (
    <Box id={id} component="section" aria-label={ariaLabel}>
      <Container>
        <SectionTitle title={title} topLabel={topLabel} />
        {loading && (
          <Skeleton
            variant="rounded"
            animation="wave"
            sx={{ width: "100%", height: 220, borderRadius: 2 }}
          />
        )}
        {!loading && !error && items.length > 0 && (
          <Box sx={{ position: "relative", mx: { xs: -1, sm: -1.5 } }}>
            <Box
              ref={emblaRef}
              sx={{ overflow: "hidden", px: { xs: 1, sm: 1.5 }, py: 1 }}
            >
              <Box sx={{ display: "flex", gap: 2 }}>
                {items.map((item, index) => (
                  <Box
                    key={getKey(item)}
                    sx={{
                      flex: {
                        xs: "0 0 min(82vw, 288px)",
                        md: "0 0 320px",
                      },
                      boxSizing: "border-box",
                    }}
                  >
                    {renderItem(item, index)}
                  </Box>
                ))}
              </Box>
            </Box>
            {isScrollable && (
              <>
                <IconButton
                  onClick={scrollPrev}
                  aria-label={`Show previous ${itemLabel}`}
                  sx={{
                    position: "absolute",
                    top: "50%",
                    left: 0,
                    transform: "translateY(-50%)",
                    bgcolor: "background.paper",
                    boxShadow: 2,
                    "&:hover": { bgcolor: "background.paper" },
                  }}
                >
                  <ArrowBackIosNewIcon fontSize="small" />
                </IconButton>
                <IconButton
                  onClick={scrollNext}
                  aria-label={`Show next ${itemLabel}`}
                  sx={{
                    position: "absolute",
                    top: "50%",
                    right: 0,
                    transform: "translateY(-50%)",
                    bgcolor: "background.paper",
                    boxShadow: 2,
                    "&:hover": { bgcolor: "background.paper" },
                  }}
                >
                  <ArrowForwardIosIcon fontSize="small" />
                </IconButton>
              </>
            )}
          </Box>
        )}
      </Container>
    </Box>
  );
}
