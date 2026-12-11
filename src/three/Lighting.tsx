import { Environment, Lightformer } from '@react-three/drei'

/**
 * Studio lighting built from light-formers only: rendered locally into an
 * environment map, so no HDR files are downloaded.
 */
export function Lighting({ warm = '#fff1e0' }: { warm?: string }) {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 6]} intensity={1.5} color={warm} />
      <directionalLight position={[-6, 2, 3]} intensity={0.8} color="#dff3ff" />
      <Environment resolution={256} frames={1}>
        {/* top softbox */}
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[10, 4, 1]} />
        {/* tall strips left & right: crisp vertical highlights on glass and metal */}
        <Lightformer form="rect" intensity={4} position={[-4, 1, 3]} rotation-y={Math.PI / 3} scale={[0.6, 9, 1]} />
        <Lightformer form="rect" intensity={3} position={[4, 1, 3]} rotation-y={-Math.PI / 3} scale={[0.6, 9, 1]} />
        {/* warm front panel */}
        <Lightformer form="rect" intensity={1.2} color={warm} position={[0, 0, 8]} scale={[8, 5, 1]} />
        {/* back rim strips */}
        <Lightformer form="rect" intensity={2.5} position={[-2.2, 0, -5]} scale={[0.3, 8, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[2.2, 0, -5]} scale={[0.3, 8, 1]} />
        {/* floor bounce */}
        <Lightformer form="rect" intensity={0.6} color="#ffe9d0" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[10, 10, 1]} />
        <Lightformer form="ring" intensity={1.5} position={[3, 3, 6]} scale={1.6} />
      </Environment>
    </>
  )
}
