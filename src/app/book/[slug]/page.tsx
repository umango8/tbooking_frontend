import { BookingPortal } from "@/components/BookingPortal";

interface BookSlugPageProps {
  params: Promise<{ slug: string }>;
}

export default async function BookSlugPage({ params }: BookSlugPageProps) {
  const { slug } = await params;
  return <BookingPortal slug={slug} />;
}
