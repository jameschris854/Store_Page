import { useCallback, useEffect, useMemo, useState } from "react";
import type { Key, ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { Box, IconButton, Skeleton, useMediaQuery } from "@mui/material";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";
import Container from "./Container";
import SectionTitle from "./Section/Title";

type Props<T> = {
  items: T[];
  loading: boolean;
  error: string | null;
  id?: string;
  fullWidthWhenSingle?: boolean;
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
  fullWidthWhenSingle = false,
  title,
  topLabel,
  ariaLabel,
  itemLabel,
  getKey,
  renderItem,
}: Props<T>) {
  const [isScrollable, setIsScrollable] = useState(false);
  const isMobile = useMediaQuery("(max-width:599.95px)");
  const carouselOptions = useMemo(
    () => ({ loop: items.length > 1, align: "start" as const }),
    [items.length]
  );
  const plugins = useMemo(
    () =>
      isMobile
        ? []
        : [Autoplay({ delay: 5_000, stopOnInteraction: true })],
    [isMobile]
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
              sx={{
                overflow: "hidden",
                px: { xs: 1, sm: 1.5 },
                py: 1,
                touchAction: "pan-y pinch-zoom",
              }}
            >
              <Box sx={{ display: "flex", gap: { xs: 1.5, sm: 2 } }}>
                {items.map((item, index) => (
                  <Box
                    key={getKey(item)}
                    sx={{
                      flex:
                        fullWidthWhenSingle && items.length === 1
                          ? "0 0 100%"
                          : {
                              xs: "0 0 min(80vw, 320px)",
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
                <Box sx={{ display: { xs: "none", sm: "block" } }}>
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
                </Box>
                <Box
                  sx={{
                    display: { xs: "flex", sm: "none" },
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 1,
                    mt: 0.5,
                  }}
                >
                  <IconButton
                    onClick={scrollPrev}
                    aria-label={`Show previous ${itemLabel}`}
                    size="small"
                  >
                    <ArrowBackIosNewIcon fontSize="small" />
                  </IconButton>
                  <Box
                    component="span"
                    sx={{ color: "text.secondary", fontSize: 12 }}
                  >
                    Swipe to see more {itemLabel}
                  </Box>
                  <IconButton
                    onClick={scrollNext}
                    aria-label={`Show next ${itemLabel}`}
                    size="small"
                  >
                    <ArrowForwardIosIcon fontSize="small" />
                  </IconButton>
                </Box>
              </>
            )}
          </Box>
        )}
      </Container>
    </Box>
  );
}
