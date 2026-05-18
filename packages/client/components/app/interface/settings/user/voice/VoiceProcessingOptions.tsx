import { useState } from "@revolt/state";
import { CategoryButton, Checkbox, Column, Text } from "@revolt/ui";

/**
 * Voice processing options
 */
export function VoiceProcessingOptions() {
  const { voice } = useState();

  return (
    <Column>
      <Text class="title">
        <>Voice Processing</>
      </Text>
      <CategoryButton.Group>
        <CategoryButton.Select
          icon={"blank"}
          title={<>Select noise suppression</>}
          options={{
            disabled: { title: <>Disabled</> },
            browser: { title: <>Browser</> },
            enhanced: {
              title: <>Enhanced</>,
              description: <>Powered by RNNoise</>,
              shortDesc: <>Enhanced (RNNoise)</>,
            },
          }}
          value={voice.noiseSupression}
          onUpdate={(ns) => (voice.noiseSupression = ns)}
        />
        <CategoryButton
          icon="blank"
          action={<Checkbox checked={voice.echoCancellation} />}
          onClick={() => (voice.echoCancellation = !voice.echoCancellation)}
        >
          <>Browser Echo Cancellation</>
        </CategoryButton>
        <CategoryButton
          icon="blank"
          action={<Checkbox checked={voice.autoGainControl} />}
          onClick={() => (voice.autoGainControl = !voice.autoGainControl)}
        >
          <>Automatic Gain Control</>
        </CategoryButton>
      </CategoryButton.Group>
    </Column>
  );
}
