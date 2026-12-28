shader_type spatial;
render_mode unshaded, cull_back;
uniform bool arcane = false;
uniform bool trim_light = false;
void fragment() {
	vec3 paint = pow(max(COLOR.rgb,vec3(0.00001)),vec3(0.455));
	float light = dot(NORMAL, normalize(vec3(-0.45,0.68,0.62)));
	float key = smoothstep(0.06,0.14,light)*0.48 + 0.52*smoothstep(-0.6,0.93,light);
	vec3 wash = mix(vec3(0.64,0.53,0.55),vec3(1.09,1.05,0.99),key);
	float edge = smoothstep(0.08,0.42,dot(NORMAL,VIEW));
	vec3 pigment = paint*wash*mix(0.71,1.,edge);
	bool glow = paint.g>0.71 && paint.r>0.72 && paint.b<0.24;
	if (trim_light) {
		float rim = pow(1.0-max(0.,dot(NORMAL,VIEW)),2.35);
		vec3 hue = arcane ? vec3(.32,.68,1.) : vec3(1.,.61,.36);
		pigment += rim*hue*(.04+.24*key);
	}
	if (arcane && paint.b>.67 && paint.b>paint.r*1.15) {
		float pulse = .38+.12*sin(TIME*3.+VERTEX.y*2.);
		pigment = mix(pigment,paint*vec3(1.,1.16,1.3),pulse);
	}
	ALBEDO = glow ? max(pigment,paint) : pigment;
}
