import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'app.dart';
import 'config.dart';
import 'data/api.dart';
import 'data/app_state.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final prefs = await SharedPreferences.getInstance();
  final state = AppState(VadolliApi(baseUrl: kApiUrl), prefs);
  runApp(VadolliApp(state: state));
  await state.init();
}
