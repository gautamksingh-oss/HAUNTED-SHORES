(function () {
    'use strict';

    function fitModelToHeight(model, targetHeight) {
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        if (!Number.isFinite(size.y) || size.y <= 0) return false;

        const scale = targetHeight / size.y;
        const center = bounds.getCenter(new THREE.Vector3());
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        model.traverse((object) => {
            if (object.isMesh) {
                object.castShadow = true;
                object.receiveShadow = true;
            }
        });
        return true;
    }

    function poseBoneSegment(root, bone, childBone) {
        if (!bone || !childBone) return;

        root.updateMatrixWorld(true);
        const start = bone.getWorldPosition(new THREE.Vector3());
        const end = childBone.getWorldPosition(new THREE.Vector3());
        const direction = end.sub(start).normalize();
        const rootRotation = root.getWorldQuaternion(new THREE.Quaternion());
        const targetDirection = new THREE.Vector3(0, -1, 0).applyQuaternion(rootRotation).normalize();
        const delta = new THREE.Quaternion().setFromUnitVectors(direction, targetDirection);
        const parentRotation = bone.parent.getWorldQuaternion(new THREE.Quaternion());
        const boneRotation = bone.getWorldQuaternion(new THREE.Quaternion());
        bone.quaternion.copy(parentRotation.invert().multiply(delta.multiply(boneRotation)));
        root.updateMatrixWorld(true);
    }

    function createBonePose(rootAxis, bone, multiplier) {
        const parentRotation = bone.parent.getWorldQuaternion(new THREE.Quaternion());
        const axis = rootAxis.clone().applyQuaternion(parentRotation.invert()).normalize();
        return {
            bone: bone,
            baseRotation: bone.quaternion.clone(),
            axis: axis,
            offset: new THREE.Quaternion(),
            multiplier: multiplier
        };
    }

    function createRig(root, model, initialWalkCycle) {
        const bones = {
            leftArm: model.getObjectByName('UpperArmL'),
            rightArm: model.getObjectByName('UpperArmR'),
            leftLeg: model.getObjectByName('UpperLegL'),
            rightLeg: model.getObjectByName('UpperLegR')
        };
        if (!bones.leftArm || !bones.rightArm || !bones.leftLeg || !bones.rightLeg) return null;

        poseBoneSegment(root, bones.leftArm, model.getObjectByName('LowerArmL'));
        poseBoneSegment(root, bones.rightArm, model.getObjectByName('LowerArmR'));
        root.updateMatrixWorld(true);

        const rootRotation = root.getWorldQuaternion(new THREE.Quaternion());
        const rootAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(rootRotation).normalize();
        return {
            root: root,
            bonePoses: [
                createBonePose(rootAxis, bones.leftLeg, 1),
                createBonePose(rootAxis, bones.rightLeg, -1),
                createBonePose(rootAxis, bones.leftArm, -0.65),
                createBonePose(rootAxis, bones.rightArm, 0.65)
            ],
            walkCycle: Number.isFinite(initialWalkCycle) ? initialWalkCycle : 0,
            walkSwing: 0
        };
    }

    function updateRig(rig, deltaTime, speed) {
        if (!rig) return;

        const moving = speed > 0;
        const dt = Number.isFinite(deltaTime) ? Math.max(0, deltaTime) : 0;
        if (moving) rig.walkCycle += dt * Math.max(8, Math.min(24, speed * 0.9));
        const targetSwing = moving ? Math.sin(rig.walkCycle) * 0.48 : 0;
        const blend = 1 - Math.exp(-14 * dt);
        rig.walkSwing += (targetSwing - rig.walkSwing) * blend;
        for (let i = 0; i < rig.bonePoses.length; i++) {
            const pose = rig.bonePoses[i];
            pose.offset.setFromAxisAngle(pose.axis, rig.walkSwing * pose.multiplier);
            pose.bone.quaternion.copy(pose.offset).multiply(pose.baseRotation);
        }
    }

    window.CharacterRig = {
        fitModelToHeight: fitModelToHeight,
        create: createRig,
        update: updateRig
    };
})();
