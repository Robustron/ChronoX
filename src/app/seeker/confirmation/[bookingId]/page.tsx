import { SeekerConfirmationPage } from "@/components/portal/seeker-pages";

export default async function Page({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return <SeekerConfirmationPage bookingId={bookingId} />;
}
