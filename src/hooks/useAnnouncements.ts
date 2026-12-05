import { useEffect, useState } from "react";
import { getAnnouncements } from "../sync/sync";
import type { Announcement } from "../types/announcement";

export default function useAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    getAnnouncements()
      .then((loadedAnnouncements) => {
        if (isActive) setAnnouncements(loadedAnnouncements);
      })
      .catch((loadError: unknown) => {
        if (isActive) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "An unexpected error occurred while loading announcements"
          );
        }
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  return { announcements, loading, error };
}
