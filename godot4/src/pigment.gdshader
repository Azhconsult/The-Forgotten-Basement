shader_type spatial;
render_mode cull_back, specular_disabled;
uniform bool luminous = false;
void fragment() {
	vec3 base = pow(max(COLOR.rgb,vec3(0.001)),vec3(0.49));
	float facing = max(dot(normalize(NORMAL),VIEW),0.);
	float edge = smoothstep(0.03,0.42,facing);
	vec3 pigment = mix(base * vec3(0.29,0.18,0.27),base,edge);
	float spark = smoothstep(0.86,0.98,max(base.r,base.b))*smoothstep(0.61,0.89,base.g)*(1.0-smoothstep(0.30,0.56,min(base.r,base.b)));
	ALBEDO = pigment*0.76;
	EMISSION = pigment*(0.21 + spark*(luminous ? 0.54 : 0.16));
	ROUGHNESS = 0.93;
}
