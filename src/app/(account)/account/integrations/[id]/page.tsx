import { PatDetailPageView } from "@modules/profile/core/src/presentation/views/PatDetailPageView";

interface PageProps {
  params: { id: string };
}

export default function PersonalAccessTokenDetailPage({ params }: PageProps) {
  const { id } = params;
  return <PatDetailPageView tokenId={id} />;
}
