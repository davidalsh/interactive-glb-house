'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export default function HouseViewer() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const container = containerRef.current
    const width = container.clientWidth
    const height = container.clientHeight

    // Scene setup
    const scene = new THREE.Scene()
    // Transparent background to blend with page
    scene.background = null

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      75,
      width / height,
      0.1,
      1000
    )
    camera.position.set(5, 5, 5)
    camera.lookAt(0, 0, 0)

    // Renderer setup with transparent background
    const renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: true // Enable transparency
    })
    renderer.setSize(width, height)
    renderer.setPixelRatio(window.devicePixelRatio)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.setClearColor(0x000000, 0) // Transparent
    container.appendChild(renderer.domElement)

    // Orbit controls
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.screenSpacePanning = false
    controls.minDistance = 1
    controls.maxDistance = 50
    controls.maxPolarAngle = Math.PI

    // Lighting - positioned above the house
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4)
    scene.add(ambientLight)

    // Main light from directly above
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0)
    directionalLight.position.set(0, 10, 0) // Directly above
    directionalLight.castShadow = true
    directionalLight.shadow.mapSize.width = 2048
    directionalLight.shadow.mapSize.height = 2048
    scene.add(directionalLight)

    // Raycaster for hover detection
    const raycaster = new THREE.Raycaster()
    const mouse = new THREE.Vector2()
    let hoveredObject: THREE.Mesh | null = null
    const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>()

    // Load GLB model
    const loader = new GLTFLoader()
    let houseModel: THREE.Group | null = null

    loader.load(
      '/house.glb',
      (gltf) => {
        houseModel = gltf.scene

        // Center the model
        const box = new THREE.Box3().setFromObject(houseModel)
        const center = box.getCenter(new THREE.Vector3())
        const size = box.getSize(new THREE.Vector3())

        // Move model to center
        houseModel.position.x = -center.x
        houseModel.position.y = -box.min.y
        houseModel.position.z = -center.z

        // Store original materials and enable shadows
        houseModel.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh
            mesh.castShadow = true
            mesh.receiveShadow = true
            // Store original material for hover effect
            originalMaterials.set(mesh, mesh.material)
          }
        })

        scene.add(houseModel)

        // Adjust camera
        const maxDim = Math.max(size.x, size.y, size.z)
        const fov = camera.fov * (Math.PI / 180)
        let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2))
        cameraZ *= 1.5

        camera.position.set(cameraZ, cameraZ * 0.7, cameraZ)
        camera.lookAt(0, size.y / 2, 0)
        controls.target.set(0, size.y / 2, 0)
        controls.update()

        setLoading(false)
        console.log('Model loaded successfully!')
        console.log('Model size:', size)
      },
      (xhr) => {
        const percent = Math.round((xhr.loaded / xhr.total) * 100)
        setLoadingProgress(percent)
      },
      (error) => {
        console.error('Error loading model:', error)
        setError('Error loading model. Check console for details.')
        setLoading(false)
      }
    )

    // Mouse move handler for hover detection
    const handleMouseMove = (event: MouseEvent) => {
      if (!houseModel) return

      const rect = renderer.domElement.getBoundingClientRect()
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

      raycaster.setFromCamera(mouse, camera)
      const intersects = raycaster.intersectObject(houseModel, true)

      // Reset previous hovered object
      if (hoveredObject && originalMaterials.has(hoveredObject)) {
        hoveredObject.material = originalMaterials.get(hoveredObject)!
        hoveredObject = null
      }

      if (intersects.length > 0) {
        const intersectedMesh = intersects[0].object as THREE.Mesh
        
        // Check if this is the roof by name or position
        const meshName = intersectedMesh.name.toLowerCase()
        const isRoofByName = meshName.includes('roof') || 
                             meshName.includes('top') || 
                             meshName.includes('ceiling')
        
        // Also check by position - roof should be at the very top
        const bbox = new THREE.Box3().setFromObject(intersectedMesh)
        const modelBox = new THREE.Box3().setFromObject(houseModel)
        const totalHeight = modelBox.max.y
        const meshMaxY = bbox.max.y
        
        // Roof should be within the top 20% of the model AND have upward facing normals
        const isAtTop = meshMaxY > totalHeight * 0.8
        
        // Check if the mesh has mostly upward-facing normals (characteristic of a roof)
        let hasUpwardNormals = false
        if (intersectedMesh.geometry) {
          const geometry = intersectedMesh.geometry
          const normals = geometry.attributes.normal
          if (normals) {
            // Sample a few normals to check if they face upward (positive Y)
            let upwardCount = 0
            const sampleSize = Math.min(10, normals.count)
            for (let i = 0; i < sampleSize; i++) {
              const idx = Math.floor((i / sampleSize) * normals.count)
              const ny = normals.getY(idx)
              if (ny > 0.5) upwardCount++ // Normal pointing up
            }
            hasUpwardNormals = upwardCount > sampleSize * 0.5
          }
        }
        
        // Consider it a roof if it matches name OR (is at top AND has upward normals)
        const isRoof = isRoofByName || (isAtTop && hasUpwardNormals)
        
        if (isRoof) {
          hoveredObject = intersectedMesh
          
          // Create soft orange material
          const orangeMaterial = new THREE.MeshStandardMaterial({
            color: 0xff8c5a, // Soft orange
            roughness: 0.5,
            metalness: 0.3,
          })
          
          intersectedMesh.material = orangeMaterial
          renderer.domElement.style.cursor = 'pointer'
          
          // Debug: log the mesh name
          console.log('Hovering over roof:', meshName || 'unnamed mesh')
        } else {
          renderer.domElement.style.cursor = 'default'
        }
      } else {
        renderer.domElement.style.cursor = 'default'
      }
    }

    renderer.domElement.addEventListener('mousemove', handleMouseMove)

    // Animation loop
    let animationId: number
    function animate() {
      animationId = requestAnimationFrame(animate)
      controls.update()
      renderer.render(scene, camera)
    }
    animate()

    // Handle resize
    const handleResize = () => {
      if (!containerRef.current) return
      const newWidth = containerRef.current.clientWidth
      const newHeight = containerRef.current.clientHeight
      camera.aspect = newWidth / newHeight
      camera.updateProjectionMatrix()
      renderer.setSize(newWidth, newHeight)
    }
    window.addEventListener('resize', handleResize)

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize)
      renderer.domElement.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(animationId)
      renderer.dispose()
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div style={{ 
      width: '100%', 
      height: '100%',
      position: 'relative',
      background: '#171717', // Match page background
    }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      
      {loading && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          color: 'white',
          fontSize: '18px',
          textAlign: 'center',
        }}>
          {error ? error : `Ładowanie... ${loadingProgress}%`}
        </div>
      )}
      
      <div style={{
        position: 'absolute',
        bottom: '15px',
        left: '15px',
        color: 'white',
        background: 'rgba(0, 0, 0, 0.4)',
        padding: '10px 15px',
        borderRadius: '6px',
        fontSize: '12px',
        opacity: 0.8,
      }}>
        Przeciągnij, aby obrócić • Przewiń, aby powiększyć
      </div>
    </div>
  )
}

