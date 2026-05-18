import { CategoryButton, Checkbox, iconSize } from "@revolt/ui";

import MdNotifications from "@material-design-icons/svg/outlined/notifications.svg?component-solid";
import MdSpeaker from "@material-design-icons/svg/outlined/speaker.svg?component-solid";

/**
 * Notifications Page
 */
export default function Notifications() {
  return (
    <CategoryButton.Group>
      <CategoryButton
        action={<Checkbox checked onChange={(value) => void value} />}
        onClick={() => void 0}
        icon={<MdNotifications {...iconSize(22)} />}
        description={
          <>
            Receive notifications while the app is open and in the background.
          </>
        }
      >
        <>Enable Desktop Notifications</>
      </CategoryButton>
      {
        /* <FormGroup>
        <CategoryButton
          action={<Checkbox value onChange={(value) => void value} />}
          onClick={() => void 0}
          icon={<MdMarkUnreadChatAlt {...iconSize(22)} />}
          description={t(
            "app.settings.pages.notifications.descriptions.enable_push"
          )}
        >
          {t("app.settings.pages.notifications.enable_push")}
        </CategoryButton>
      </FormGroup> */
      }
      <CategoryButton.Collapse
        title={<>Sounds</>}
        icon={<MdSpeaker {...iconSize(22)} />}
      >
        <CategoryButton
          action={<Checkbox checked onChange={(value) => void value} />}
          onClick={() => void 0}
          icon="blank"
        >
          <>Message Received</>
        </CategoryButton>
        <CategoryButton
          action={<Checkbox onChange={(value) => void value} />}
          onClick={() => void 0}
          icon="blank"
        >
          <>Message Sent</>
        </CategoryButton>
        <CategoryButton
          action={<Checkbox checked onChange={(value) => void value} />}
          onClick={() => void 0}
          icon="blank"
        >
          <>User Joined Call</>
        </CategoryButton>
        <CategoryButton
          action={<Checkbox checked onChange={(value) => void value} />}
          onClick={() => void 0}
          icon="blank"
        >
          <>User Left Call</>
        </CategoryButton>
      </CategoryButton.Collapse>
    </CategoryButton.Group>
  );
}
