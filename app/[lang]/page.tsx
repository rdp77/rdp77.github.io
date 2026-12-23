import { DashboardHero } from "@/components/sections/hero";
import { Dashboard } from "@/components/dashboard";
import { getLang } from "@/lib/i18n/server";
import { alternates } from "@/lib/seo";
import { Container } from "@/components/ui/primitives";

export const generateMetadata = async () => ({ alternates: alternates(await getLang(), "/") });

export default function Home() {
  return (
    <div className="dash">
      <DashboardHero />
      <Container className="py-12 md:py-16">
        <Dashboard />
      </Container>
    </div>
  );
}
