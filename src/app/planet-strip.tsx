import Image from "next/image";

const planets = [
  { name: "Moon", image: "/planets/moon.png" },
  { name: "Mars", image: "/planets/mars.png" },
  { name: "Mercury", image: "/planets/mercury.png" },
  { name: "Jupiter", image: "/planets/jupiter.png" },
  { name: "Venus", image: "/planets/venus.png" },
  { name: "Saturn", image: "/planets/saturn.png" },
];

function PlanetItems({ duplicate = false, copy = 0 }: { duplicate?: boolean; copy?: number }) {
  return <div className="planet-items" aria-hidden={duplicate || undefined}>
    {planets.map((planet) => <div className={`planet-item ${planet.name === "Saturn" ? "planet-saturn" : ""}`} key={`${copy}-${planet.name}`}>
      <Image src={planet.image} alt={duplicate ? "" : planet.name} width={48} height={48} />
      <span>{planet.name}</span>
    </div>)}
  </div>;
}

export default function PlanetStrip() {
  return <section className="planet-strip" aria-label="Planets">
    <div className="planet-marquee"><div className="planet-track"><PlanetItems/><PlanetItems duplicate copy={1}/><PlanetItems duplicate copy={2}/><PlanetItems duplicate copy={3}/></div></div>
  </section>;
}
