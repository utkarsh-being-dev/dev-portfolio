import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Projects from "@/components/Projects";
import Skills from "@/components/Skills";
import Certificates from "@/components/Certificates";
import RibbonBackdrop from "@/components/fx/RibbonBackdrop";
import AvailabilityBanner from "@/components/AvailabilityBanner";
import Contact from "@/components/Contact";
import Location from "@/components/Location";
import ScrollProgress from "@/components/effects/ScrollProgress";
import UserCursor from "@/components/effects/UserCursor";
import Loader from "@/components/Loader";
import Section3D from "@/components/fx/Section3D";
import ChatWidget from "@/components/ChatWidget";

export default function Home() {
  return (
    <UserCursor
      name="Utkarsh"
      color="#DDA83F"
      textColor="#0B0F0D"
      size={30}
      fullScreen
      // "clip" instead of the default "hidden", which stops position: sticky from working
      style={{ width: "100%", height: "auto", overflow: "clip" }}
    >
      <Loader />
      <ScrollProgress />
      <Nav />
      <main className="overflow-x-clip">
        <Hero />
        <div className="relative isolate">
          <RibbonBackdrop />
          <Section3D word="about"><About /></Section3D>
          <Section3D word="build"><Projects /></Section3D>
          <Section3D word="certs"><Certificates /></Section3D>
          <Section3D word="stack"><Skills /></Section3D>
          <AvailabilityBanner />
          <Section3D word="hello"><Contact /></Section3D>
          <Section3D word="earth" depth={80}><Location /></Section3D>
        </div>
      </main>
      <ChatWidget />
    </UserCursor>
  );
}
