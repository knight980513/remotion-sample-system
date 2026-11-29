import React from 'react';

export const SketchFilter: React.FC = () => (
	<svg style={{ position: 'absolute', width: 0, height: 0 }}>
		<defs>
			<filter id="handdrawn-sketch">
				<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
				<feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
			</filter>
		</defs>
	</svg>
);
