"""Update the web payload in an existing Godot release, then align and sign it."""
from pathlib import Path
import argparse
import base64
import hashlib
from io import BytesIO
import os
import re
import struct
import subprocess
import zipfile


def optimize_web_images(payload):
    from PIL import Image

    converted = {}

    def compact(match):
        original = match[0]
        if len(original) < 256 * 1024:
            return original
        key = hashlib.sha256(original).digest()
        if key not in converted:
            with Image.open(BytesIO(base64.b64decode(match[1]))) as image:
                with BytesIO() as result:
                    image.save(result, 'WEBP', quality=91, method=4)
                    webp = b'data:image/webp;base64,' + base64.b64encode(result.getbuffer())
            converted[key] = webp if len(webp) < len(original) else original
        return converted[key]

    return re.sub(rb'data:image/png;base64,([A-Za-z0-9+/=]+)', compact, payload)


def update_manifest(data, old_code, new_code, old_name, new_name):
    manifest = bytearray(data)
    resource_ids = ()
    version_code_offset = None
    offset = 8
    while offset < len(manifest):
        kind, header_size, size = struct.unpack_from('<HHI', manifest, offset)
        if size < header_size or header_size < 8:
            raise ValueError('Malformed binary manifest chunk')
        if kind == 0x0180:
            resource_ids = struct.unpack_from(f'<{(size - header_size) // 4}I', manifest, offset + header_size)
        elif kind == 0x0102:
            extension = offset + header_size
            start, stride, count = struct.unpack_from('<HHH', manifest, extension + 8)
            for index in range(count):
                attribute = extension + start + index * stride
                _, name, _, value_size, _, value_type, value = struct.unpack_from('<IIIHBBI', manifest, attribute)
                if name < len(resource_ids) and resource_ids[name] == 0x0101021B:
                    assert version_code_offset is None and value_size == 8 and value_type == 16 and value == old_code
                    version_code_offset = attribute + 16
        offset += size
    assert offset == len(manifest) and version_code_offset is not None
    struct.pack_into('<I', manifest, version_code_offset, new_code)
    assert len(old_name) == len(new_name)
    for encoding in ('utf-8', 'utf-16-le'):
        if manifest.count(old_name.encode(encoding)) == 1:
            return manifest.replace(old_name.encode(encoding), new_name.encode(encoding), 1)
    raise ValueError('Version name not found uniquely in the manifest string pool')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', type=Path)
    parser.add_argument('target', type=Path)
    payload_group = parser.add_mutually_exclusive_group()
    payload_group.add_argument('--preview-html', type=Path)
    payload_group.add_argument('--player-html', type=Path)
    parser.add_argument('--optimize-web-images', action='store_true')
    parser.add_argument('--old-version-code', type=int)
    parser.add_argument('--old-version-name')
    parser.add_argument('--version-code', type=int)
    parser.add_argument('--version-name')
    args = parser.parse_args()
    base, target = args.base.resolve(), args.target.resolve()
    project = Path(__file__).resolve().parents[1]
    tools = project.parent / 'android-tools'
    build_tools = tools / 'sdk/build-tools/36.1.0'
    if args.preview_html or args.player_html:
        before, after = (args.preview_html or args.player_html).read_bytes().rsplit(b'</body>', 1)
        host = (project / 'native/android-host.js').read_bytes()
        payload = before + b'<script>' + host + b'</script></body>' + after
        version = (5, 5, '0.1.4-mobile', '0.1.4-revive')
    else:
        payload = (project / 'android/build/web_assets/web/index.html').read_bytes()
        version = (4, 5, '0.1.3-mobile', '0.1.4-mobile')
    if args.optimize_web_images:
        payload = optimize_web_images(payload)
    old_code, new_code, old_name, new_name = version
    if args.player_html and any(value is None for value in
                                (args.old_version_code, args.old_version_name, args.version_code, args.version_name)):
        parser.error('--player-html requires explicit source and target version code and name')
    version = (args.old_version_code if args.old_version_code is not None else old_code,
               args.version_code if args.version_code is not None else new_code,
               args.old_version_name if args.old_version_name is not None else old_name,
               args.version_name if args.version_name is not None else new_name)
    stage = tools / 'temp'
    unsigned = stage / 'chapter-one-unsigned.apk'
    aligned = stage / 'chapter-one-aligned.apk'
    keystore = tools / 'profile/Godot/keystores/debug.keystore'
    with zipfile.ZipFile(base) as original, zipfile.ZipFile(unsigned, 'w') as patched:
        assert original.getinfo('assets/web/index.html')
        for entry in original.infolist():
            if entry.filename.upper().startswith('META-INF/') and entry.filename.upper().endswith(('.SF', '.RSA', '.DSA', '.EC', 'MANIFEST.MF')):
                continue
            data = original.read(entry)
            if entry.filename == 'AndroidManifest.xml':
                data = update_manifest(data, *version)
            if entry.filename == 'assets/web/index.html':
                data = payload
            entry.extra = b''
            patched.writestr(entry, data)
    subprocess.run([build_tools / 'zipalign.exe', '-P', '16', '-f', '4', unsigned, aligned], check=True)
    env = dict(os.environ, JAVA_HOME=str(next(p for p in (tools / 'java').iterdir() if p.is_dir())))
    subprocess.run([str(build_tools / 'apksigner.bat'), 'sign', '--ks', str(keystore), '--ks-key-alias', 'androiddebugkey',
                    '--ks-pass', 'pass:android', '--key-pass', 'pass:android', '--v4-signing-enabled', 'false',
                    '--out', str(target), str(aligned)], check=True, env=env)


if __name__ == '__main__':
    main()
