const features = [
  "Daily Panchangam",
  "Visesha Muhurtas",
  "Free Horoscope",
  "Gocharas",
  "Bhakthi Slokas",
];

export default function RotatingFeature() {
  return <span className="home-feature-rotator" aria-label={`Features include ${features.join(", ")}`}>
    {features.map((feature, index) => <span className="rotating-feature-item" key={feature} style={{ animationDelay: `-${index * 1.2}s` }} aria-hidden="true">
      {feature}
    </span>)}
  </span>;
}
