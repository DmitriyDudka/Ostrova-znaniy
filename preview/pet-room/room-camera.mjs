import * as T from 'three';

// A camera standing in the room, not an orthographic view of a miniature.
export function createInteriorCamera(){
 const camera=new T.PerspectiveCamera(50,1,.07,45);
 camera.position.set(.42,2.42,6.23);
 camera.lookAt(-.08,1.62,-2.45);
 return camera;
}
export function frameInterior(camera,aspect,zoom){
 camera.aspect=aspect;
 // Keep the viewport generous on narrow phones without shrinking the pet
 // on wide monitors and without disturbing the familiar zoom controls.
 camera.fov=aspect<.85?55:53;
 camera.zoom=zoom;
 camera.updateProjectionMatrix();
}
