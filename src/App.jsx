import { Canvas } from "@react-three/fiber";
import { Experience } from "./scene/Experience";
import UiLayer from "./ui/UiLayer";
import GestureRecognition from "./components/GestureRecognition";
import GestureDebugger from "./components/GestureDebugger";
import GestureInstructions from "./components/GestureInstructions";
import GlobeAPI from "./components/GlobeAPI";
import VideoPlayer from "./components/VideoPlayer";
import OrbitControlsToggle from "./components/OrbitControlsToggle";

function App() {
  return (
    <>
      <OrbitControlsToggle />
      <UiLayer />
      <GestureRecognition /> 
      <GestureDebugger />
      <GestureInstructions />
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
