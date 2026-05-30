import { SeekerProviderDetailPage } from "@/components/portal/seeker-pages";

export default async function Page({
  params,
}: {
  params: Promise<{ providerId: string }>;
}) {
  const { providerId } = await params;
  return <SeekerProviderDetailPage providerId={providerId} />;
}
