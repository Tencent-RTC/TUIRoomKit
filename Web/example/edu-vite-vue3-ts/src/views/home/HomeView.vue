<template>
  <div class="home-view">
    <component
      :is="PreClassView"
      v-if="!showClass"
      class="home-preclass"
      :role="classRole"
      :resume-room-id="resumeRoomId"
      @join="enterFromLobby"
      @logout="logout"
      @role-change="switchClassRole"
      @resume-dismiss="forgetResumeRoom"
    />
    <div v-show="showClass" ref="roomContainer" class="home-classroom" />
    <!-- Pre-join device check: `join` from the lobby only opens this page;
         joinRoom runs when the page emits `enter`. -->
    <DeviceDetect
      v-if="precheckRoomId"
      :room-id="precheckRoomId"
      @close="precheckRoomId = ''"
      @enter="enterFromPrecheck"
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { LoginStatus, useLoginState } from 'tuikit-atomicx-vue3/room';
import { DeviceDetect, PreClassView, RoomKit, RoomScene } from '@tencentcloud/roomkit-web-vue3';
import type { CoursewareItem } from '@tencentcloud/roomkit-web-vue3';
import { clearAutoLoginRecord } from '../../features/Login/hooks/useLoginSession';
import {
  classRole,
  forgetResumeRoom,
  rememberResumeRoom,
  resumeRoomId,
  switchClassRole,
} from './lobbyState';

const coursewareBase = 'https://web.sdk.qcloud.com/hybrid/room/courseware/';

const coursewareList: CoursewareItem[] = [
  { coursewareId: 'math', url: `${coursewareBase}math.pdf`, name: '椭圆的数学奥秘.pdf', totalPageCount: 9 },
  { coursewareId: 'math-static', url: `${coursewareBase}math-static.pptx`, name: '数学静态课件-认识图形.pptx', totalPageCount: 10 },
  { coursewareId: 'english-dynamic', url: `${coursewareBase}english-dynamic.pptx`, name: '英语动态课件-Animals.pptx', totalPageCount: 10 },
];

const user = JSON.parse(sessionStorage.getItem('tuiRoom-userInfo') || '{}');
const credentials = { sdkAppId: user.SDKAppID, userId: user.userID, userSig: user.userSig };

const router = useRouter();
const { login, logout: logoutUser, loginStatus } = useLoginState();

const roomContainer = ref<HTMLElement>();
const showClass = ref(false);
const precheckRoomId = ref('');

const roomKit = RoomKit.getInstance(credentials);
// Every exit RoomKit reports is a deliberate end, so only a refresh keeps the record.
const offExited = roomKit.on('exited', () => {
  forgetResumeRoom();
  showClass.value = false;
  precheckRoomId.value = '';
});

async function ensureLogin() {
  if (loginStatus.value !== LoginStatus.LOGINED) {
    await login(credentials);
  }
}

function enterFromLobby(roomId: string) {
  precheckRoomId.value = roomId;
}

/** The classroom container must be visible while the join runs its loading view. */
async function enterFromPrecheck(preference: { preferCameraOn: boolean; preferMicrophoneOn: boolean }) {
  const roomId = precheckRoomId.value;
  showClass.value = true;
  precheckRoomId.value = '';
  roomKit.setCoursewareList(coursewareList);
  try {
    await roomKit.join({
      roomId,
      scene: RoomScene.Education,
      container: { appendTo: roomContainer.value! },
      mediaPreference: preference,
    });
    rememberResumeRoom(roomId);
  } catch (error) {
    // RoomKit already alerts (password, missing class) and emits `exited`; this only keeps the rejection handled.
    console.error('[Home] Failed to enter the class:', error);
  }
}

async function logout() {
  sessionStorage.removeItem('tuiRoom-userInfo');
  clearAutoLoginRecord();
  forgetResumeRoom();
  await logoutUser().catch(() => {});
  router.replace('/login');
}

// A refresh inside a class lands in the lobby, which offers the resume banner instead of entering here.
onMounted(async () => {
  // The lobby preview and the course list both need a logged-in engine.
  await ensureLogin();
});

onBeforeUnmount(() => {
  offExited();
  RoomKit.destroyInstance();
});
</script>

<style lang="scss" scoped>
.home-view,
.home-preclass,
.home-classroom {
  width: 100%;
  height: 100%;
}
</style>
