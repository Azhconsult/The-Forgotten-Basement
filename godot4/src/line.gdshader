shader_type spatial;
render_mode unshaded, cull_front;
void vertex() {
	vec4 p = MODELVIEW_MATRIX*vec4(VERTEX,1.);
	p.xyz += normalize(MODELVIEW_NORMAL_MATRIX*NORMAL)*0.023;
	p.z -= 0.036;
	POSITION = PROJECTION_MATRIX*p;
}
void fragment() {
	ALBEDO = vec3(0.136,0.074,0.065);
}
