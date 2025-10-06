import { Canvas } from "@react-three/fiber";
import { Experience } from "./scene/Experience";
import UiLayer from "./ui/UiLayer";
import HandTracking from "./components/HandTracking";
import GlobeAPI from "./components/GlobeAPI";
import VideoPlayer from "./components/VideoPlayer";

function App() {
  return (
    <>
      <UiLayer />
      <HandTracking />
      {/* <GlobeAPI /> */}
      <VideoPlayer />
      <Canvas shadows camera={{ position: [3, 3, 3], fov: 55 }}>
        <color attach="background" args={["#000000"]} />
        <Experience />
      </Canvas>
    </>
  );
}

export default App;
