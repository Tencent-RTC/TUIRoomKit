import {
  commonJoinFields, creationFields, createFieldValidator, createParameterValidator, createUIConfigFields, credentials,
  interceptorFields, isFunction, isObject, objectOf, optional, optionalBoolean, roomId, validateCoursewareList,
} from '../roomkitManager/validation';

const joinFields = {
  roomId,
  ...commonJoinFields,
  mediaPreference: optional(objectOf({
    preferMicrophoneOn: optionalBoolean,
    preferCameraOn: optionalBoolean,
  })),
};

const eventListener = {
  event: createFieldValidator('Event', value => value === 'exited', 'string'),
  handler: createFieldValidator('Handler', isFunction, 'function'),
};

const objectField = createFieldValidator('Object', isObject, 'object');
const themeStyle = createFieldValidator('ThemeStyle', value => value === 'light' || value === 'dark', 'string');
const uiConfig = objectOf({
  ...createUIConfigFields(themeStyle),
  icons: optional(objectField),
  contactList: optional(createFieldValidator('ContactProvider', isFunction, 'function')),
});

export const validateParameters = createParameterValidator('RoomKit', {
  getInstance: { credentials },
  destroyInstance: {},
  createAndJoin: { options: objectOf({ ...joinFields, ...creationFields }) },
  join: { options: objectOf(joinFields) },
  leave: {},
  end: {},
  on: eventListener,
  off: eventListener,
  onWill: interceptorFields,
  setUIConfig: { options: uiConfig },
  setCoursewareList: { coursewareList: validateCoursewareList },
});
